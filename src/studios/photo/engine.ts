import {
  Adjustments,
  BgMode,
  Layer,
  Lut3D,
  MockupMode,
  WatermarkConfig,
  defaultAdjustments,
} from './types';
import { applyColorPipelineToData, isAdjNeutral } from './color';

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Apply a grayscale mask canvas onto an RGBA layer canvas (white = keep, black = hide) */
export function applyMaskToCanvas(
  src: HTMLCanvasElement,
  mask: HTMLCanvasElement,
  inverted = false,
): HTMLCanvasElement {
  const out = makeCanvas(src.width, src.height);
  const g = out.getContext('2d')!;
  g.drawImage(src, 0, 0);
  const mc = makeCanvas(src.width, src.height);
  const mg = mc.getContext('2d')!;
  mg.drawImage(mask, 0, 0, mc.width, mc.height);
  const md = mg.getImageData(0, 0, mc.width, mc.height).data;
  const od = g.getImageData(0, 0, out.width, out.height);
  const d = od.data;
  for (let i = 0; i < d.length; i += 4) {
    let m = (0.299 * md[i] + 0.587 * md[i + 1] + 0.114 * md[i + 2]) / 255;
    if (inverted) m = 1 - m;
    d[i + 3] = Math.round(d[i + 3] * m);
  }
  g.putImageData(od, 0, 0);
  return out;
}

function drawLayerContent(g: CanvasRenderingContext2D, l: Layer, docW: number, docH: number): void {
  const cx = l.x + l.w / 2;
  const cy = l.y + l.h / 2;
  const rot = ((l.rotation || 0) * Math.PI) / 180;
  g.save();
  if (l.type !== 'fill') {
    g.translate(cx, cy);
    if (rot) g.rotate(rot);
    if (l.flipH || l.flipV) g.scale(l.flipH ? -1 : 1, l.flipV ? -1 : 1);
    g.translate(-l.w / 2, -l.h / 2);
  }

  // Layer styles
  if (l.style?.shadowOn) {
    g.shadowColor = l.style.shadowColor || 'rgba(0,0,0,0.55)';
    g.shadowBlur = l.style.shadowBlur ?? 18;
    g.shadowOffsetX = l.style.shadowX ?? 0;
    g.shadowOffsetY = l.style.shadowY ?? 8;
  } else if (l.style?.glowOn) {
    g.shadowColor = l.style.glowColor || '#facc15';
    g.shadowBlur = l.style.glowBlur ?? 24;
    g.shadowOffsetX = 0;
    g.shadowOffsetY = 0;
  }

  if (l.type === 'raster' && (l.canvas || l.smartSource)) {
    const srcCv = l.isSmartObject && l.smartSource ? l.smartSource : l.canvas!;
    if (l.isSmartObject && l.smartFilter) {
      const filters: string[] = [];
      if (l.smartFilter.blur && l.smartFilter.blur > 0) filters.push(`blur(${l.smartFilter.blur}px)`);
      if (l.smartFilter.grayscale) filters.push('grayscale(1)');
      if (filters.length) g.filter = filters.join(' ');
    }
    g.drawImage(srcCv, 0, 0, l.w, l.h);
    g.filter = 'none';
  } else if (l.type === 'fill') {
    g.fillStyle = l.fill || '#3554f5';
    g.fillRect(0, 0, docW, docH);
  } else if (l.type === 'text') {
    const fs = l.size || 48;
    const tracking = l.letterSpacing || 0;
    const lh = fs * (l.lineHeight || 1.18);
    const arc = l.textArc || 0;
    g.fillStyle = l.color || '#ffffff';
    g.font = `${l.italic ? 'italic ' : ''}${l.bold ? '800 ' : '700 '}${fs}px ${l.font || 'system-ui, sans-serif'}`;
    g.textBaseline = 'top';
    g.textAlign = l.align || 'left';
    if (!l.style?.shadowOn && !l.style?.glowOn) {
      g.shadowColor = 'rgba(0,0,0,0.32)';
      g.shadowBlur = 10;
    }
    const lines = String(l.text || '').split('\n');
    const measureTracked = (txt: string) => {
      if (!tracking) return g.measureText(txt).width;
      let total = 0;
      for (let i = 0; i < txt.length; i++) total += g.measureText(txt[i]).width + (i < txt.length - 1 ? tracking : 0);
      return total;
    };
    const drawTrackedLine = (txt: string, baseX: number, baseY: number, stroke: boolean) => {
      if (!tracking && !arc) {
        if (stroke) g.strokeText(txt, baseX, baseY);
        else g.fillText(txt, baseX, baseY);
        return;
      }
      const lineW = measureTracked(txt);
      if (Math.abs(arc) >= 4 && txt.length > 0) {
        // Circular arc warp: bend characters smoothly along a curve of radius R
        const sweep = (arc / 100) * Math.PI * 0.95;
        const radius = Math.max(fs * 1.4, lineW / Math.max(0.12, Math.abs(sweep)));
        const cxArc = l.w / 2;
        const cyArc = arc > 0 ? baseY + radius : baseY + fs - radius;
        const prevAlign = g.textAlign;
        g.textAlign = 'center';
        let acc = 0;
        for (let i = 0; i < txt.length; i++) {
          const ch = txt[i];
          const cw = g.measureText(ch).width;
          const frac = (acc + cw / 2) / Math.max(1, lineW) - 0.5;
          const ang = frac * sweep;
          g.save();
          g.translate(cxArc, cyArc);
          g.rotate(arc > 0 ? ang : -ang);
          const ry = arc > 0 ? -radius : radius - fs;
          if (stroke) g.strokeText(ch, 0, ry);
          else g.fillText(ch, 0, ry);
          g.restore();
          acc += cw + tracking;
        }
        g.textAlign = prevAlign;
        return;
      }
      // Straight text with manual letterSpacing (works uniformly across Canvas engines)
      let x = g.textAlign === 'center' ? baseX - lineW / 2 : g.textAlign === 'right' ? baseX - lineW : baseX;
      const prevAlign = g.textAlign;
      g.textAlign = 'left';
      for (let i = 0; i < txt.length; i++) {
        const ch = txt[i];
        if (stroke) g.strokeText(ch, x, baseY);
        else g.fillText(ch, x, baseY);
        x += g.measureText(ch).width + tracking;
      }
      g.textAlign = prevAlign;
    };

    const tx = l.align === 'center' ? l.w / 2 : l.align === 'right' ? l.w : 0;
    if (l.style?.strokeOn && (l.style.strokeSize ?? 0) > 0) {
      g.strokeStyle = l.style.strokeColor || '#000000';
      g.lineWidth = (l.style.strokeSize ?? 2) * 2;
      g.lineJoin = 'round';
      lines.forEach((ln, i) => drawTrackedLine(ln, tx, i * lh, true));
    }
    lines.forEach((ln, i) => drawTrackedLine(ln, tx, i * lh, false));
  } else if (l.type === 'shape') {
    g.strokeStyle = l.stroke || '#facc15';
    g.fillStyle = l.fill || '#facc15';
    g.lineWidth = l.sw || 4;
    if (l.shape === 'rect') {
      if (l.fillOn) g.fillRect(0, 0, l.w, l.h);
      g.strokeRect(0, 0, l.w, l.h);
    } else if (l.shape === 'roundrect') {
      g.beginPath();
      g.roundRect(0, 0, l.w, l.h, l.radius ?? 16);
      if (l.fillOn) g.fill();
      g.stroke();
    } else if (l.shape === 'ellipse') {
      g.beginPath();
      g.ellipse(l.w / 2, l.h / 2, Math.abs(l.w / 2), Math.abs(l.h / 2), 0, 0, Math.PI * 2);
      if (l.fillOn) g.fill();
      g.stroke();
    } else if (l.shape === 'arrow') {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(l.w, l.h);
      g.stroke();
      const ang = Math.atan2(l.h, l.w);
      const sz = Math.max(12, (l.sw || 4) * 3.5);
      g.beginPath();
      g.moveTo(l.w, l.h);
      g.lineTo(l.w - sz * Math.cos(ang - 0.45), l.h - sz * Math.sin(ang - 0.45));
      g.lineTo(l.w - sz * Math.cos(ang + 0.45), l.h - sz * Math.sin(ang + 0.45));
      g.closePath();
      g.fill();
    }
  }
  g.restore();

  // Optional stroke outline for raster layers
  if (l.type === 'raster' && l.style?.strokeOn && (l.style.strokeSize ?? 0) > 0) {
    g.save();
    g.translate(cx, cy);
    if (rot) g.rotate(rot);
    g.strokeStyle = l.style.strokeColor || '#ffffff';
    g.lineWidth = l.style.strokeSize ?? 3;
    g.strokeRect(-l.w / 2, -l.h / 2, l.w, l.h);
    g.restore();
  }
}

function renderSingleLayer(l: Layer, docW: number, docH: number): HTMLCanvasElement {
  const c = makeCanvas(docW, docH);
  const g = c.getContext('2d')!;
  drawLayerContent(g, l, docW, docH);
  if (l.mask && l.maskEnabled !== false) {
    return applyMaskToCanvas(c, l.mask, !!l.maskInverted);
  }
  return c;
}

/** Composite a flat layer list with support for groups, pixel masks, clipping masks, and adjustment layers */
function compositeLayerList(
  subset: Layer[],
  allLayers: Layer[],
  docW: number,
  docH: number,
  bgMode: BgMode,
  isRoot: boolean,
): HTMLCanvasElement {
  const out = makeCanvas(docW, docH);
  const g = out.getContext('2d')!;
  if (isRoot) {
    if (bgMode === 'white') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, docW, docH); }
    else if (bgMode === 'dark') { g.fillStyle = '#0f172a'; g.fillRect(0, 0, docW, docH); }
  }

  let lastBaseCanvas: HTMLCanvasElement | null = null;
  for (const l of subset) {
    if (!l.visible) {
      if (!l.clipped) lastBaseCanvas = null;
      continue;
    }

    if (l.type === 'adjustment') {
      if (!l.adjData || isAdjNeutral(l.adjData)) continue;
      const merged: Adjustments = { ...defaultAdjustments(), ...l.adjData };
      const snap = makeCanvas(docW, docH);
      const sg = snap.getContext('2d')!;
      sg.drawImage(out, 0, 0);
      const id = sg.getImageData(0, 0, docW, docH);
      applyColorPipelineToData(id.data, docW, docH, merged, null, false);
      sg.putImageData(id, 0, 0);
      const masked = l.mask && l.maskEnabled !== false ? applyMaskToCanvas(snap, l.mask, !!l.maskInverted) : snap;
      g.save();
      g.globalAlpha = l.opacity ?? 1;
      g.globalCompositeOperation = l.blend || 'source-over';
      g.drawImage(masked, 0, 0);
      g.restore();
      continue;
    }

    let layerCanvas: HTMLCanvasElement;
    if (l.type === 'group') {
      const children = allLayers.filter((c) => c.parentId === l.id);
      layerCanvas = compositeLayerList(children, allLayers, docW, docH, 'transparent', false);
      if (l.mask && l.maskEnabled !== false) {
        layerCanvas = applyMaskToCanvas(layerCanvas, l.mask, !!l.maskInverted);
      }
    } else {
      layerCanvas = renderSingleLayer(l, docW, docH);
    }

    if (l.clipped && lastBaseCanvas) {
      // Clip this layer strictly to the alpha channel of the base layer directly below
      const clippedCv = makeCanvas(docW, docH);
      const cg = clippedCv.getContext('2d')!;
      cg.drawImage(layerCanvas, 0, 0);
      cg.globalCompositeOperation = 'destination-in';
      cg.drawImage(lastBaseCanvas, 0, 0);
      g.save();
      g.globalAlpha = l.opacity ?? 1;
      g.globalCompositeOperation = l.blend || 'source-over';
      g.drawImage(clippedCv, 0, 0);
      g.restore();
    } else {
      g.save();
      g.globalAlpha = l.opacity ?? 1;
      g.globalCompositeOperation = l.blend || 'source-over';
      g.drawImage(layerCanvas, 0, 0);
      g.restore();
      lastBaseCanvas = layerCanvas;
    }
  }
  return out;
}

export function compositeDocument(
  layers: Layer[],
  docW: number,
  docH: number,
  bgMode: BgMode,
): HTMLCanvasElement {
  const roots = layers.filter((l) => !l.parentId || !layers.some((p) => p.id === l.parentId && p.type === 'group'));
  return compositeLayerList(roots, layers, docW, docH, bgMode, true);
}

export function applyGlobalAdjustments(
  srcCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  adj: Adjustments,
  activeLut: Lut3D | null,
  wm: WatermarkConfig,
): HTMLCanvasElement {
  targetCanvas.width = srcCanvas.width;
  targetCanvas.height = srcCanvas.height;
  const g = targetCanvas.getContext('2d')!;
  const w = targetCanvas.width, h = targetCanvas.height;

  g.filter = adj.blur > 0 ? `blur(${adj.blur}px)` : 'none';
  if (adj.fx === 'pixel') {
    const ps = Math.max(2, adj.pixelate || 10);
    const pw = Math.max(8, Math.round(w / ps));
    const ph = Math.max(8, Math.round(h / ps));
    const tc = makeCanvas(pw, ph);
    tc.getContext('2d')!.drawImage(srcCanvas, 0, 0, pw, ph);
    g.imageSmoothingEnabled = false;
    g.drawImage(tc, 0, 0, w, h);
    g.imageSmoothingEnabled = true;
  } else {
    g.drawImage(srcCanvas, 0, 0);
  }
  g.filter = 'none';

  const needPix = !isAdjNeutral(adj) || (activeLut !== null && adj.lutStrength > 0);
  if (needPix) {
    const id = g.getImageData(0, 0, w, h);
    applyColorPipelineToData(id.data, w, h, adj, activeLut, true);
    g.putImageData(id, 0, 0);
  }

  if (adj.vignette > 0) {
    const rad = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    rad.addColorStop(0, 'rgba(0,0,0,0)');
    rad.addColorStop(1, `rgba(0,0,0,${((adj.vignette / 100) * 0.85).toFixed(2)})`);
    g.fillStyle = rad;
    g.fillRect(0, 0, w, h);
  }

  if (wm.on && wm.text) {
    g.save();
    g.globalAlpha = wm.opacity;
    g.fillStyle = wm.color;
    g.font = `700 ${wm.size}px system-ui, sans-serif`;
    if (wm.pos === 'tile') {
      g.rotate(-Math.PI / 6);
      for (let y = -h; y < h * 2; y += 110) {
        for (let x = -w; x < w * 2; x += 260) {
          g.fillText(wm.text, x, y);
        }
      }
    } else {
      const pad = 22;
      g.textAlign = wm.pos.endsWith('r') ? 'right' : 'left';
      g.textBaseline = wm.pos.startsWith('b') ? 'bottom' : 'top';
      g.fillText(wm.text, wm.pos.endsWith('r') ? w - pad : pad, wm.pos.startsWith('b') ? h - pad : pad);
    }
    g.restore();
  }
  return targetCanvas;
}

export function getMockupMetrics(mockup: MockupMode): { pad: number; chr: number } {
  return { pad: mockup === 'none' ? 0 : 48, chr: mockup === 'macos' ? 34 : 0 };
}

export interface HandlePos {
  id: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rot';
  x: number;
  y: number;
  cursor: string;
}

export function getLayerHandles(l: Layer): HandlePos[] {
  const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
  const rad = ((l.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const pt = (lx: number, ly: number) => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  });
  const hw = l.w / 2, hh = l.h / 2;
  return [
    { id: 'nw', ...pt(-hw, -hh), cursor: 'nwse-resize' },
    { id: 'n', ...pt(0, -hh), cursor: 'ns-resize' },
    { id: 'ne', ...pt(hw, -hh), cursor: 'nesw-resize' },
    { id: 'e', ...pt(hw, 0), cursor: 'ew-resize' },
    { id: 'se', ...pt(hw, hh), cursor: 'nwse-resize' },
    { id: 's', ...pt(0, hh), cursor: 'ns-resize' },
    { id: 'sw', ...pt(-hw, hh), cursor: 'nesw-resize' },
    { id: 'w', ...pt(-hw, 0), cursor: 'ew-resize' },
    { id: 'rot', ...pt(0, -hh - 28), cursor: 'grab' },
  ];
}

export function drawTransformBox(
  ctx: CanvasRenderingContext2D,
  l: Layer,
  ox = 0,
  oy = 0,
  zoom = 1,
): void {
  const hs = getLayerHandles(l);
  const nw = hs[0], n = hs[1], ne = hs[2], se = hs[4], sw = hs[6], rot = hs[8];
  const hsPx = Math.max(5, Math.round(6 / zoom));
  ctx.save();
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = Math.max(1.2, 2 / zoom);
  ctx.beginPath();
  ctx.moveTo(ox + nw.x, oy + nw.y);
  ctx.lineTo(ox + ne.x, oy + ne.y);
  ctx.lineTo(ox + se.x, oy + se.y);
  ctx.lineTo(ox + sw.x, oy + sw.y);
  ctx.closePath();
  ctx.stroke();

  // Stem to rotation knob
  ctx.beginPath();
  ctx.moveTo(ox + n.x, oy + n.y);
  ctx.lineTo(ox + rot.x, oy + rot.y);
  ctx.stroke();

  // Resize handles
  for (const h of hs) {
    if (h.id === 'rot') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1, 1.5 / zoom);
      ctx.beginPath();
      ctx.arc(ox + h.x, oy + h.y, hsPx * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = Math.max(1, 1.5 / zoom);
      ctx.fillRect(ox + h.x - hsPx, oy + h.y - hsPx, hsPx * 2, hsPx * 2);
      ctx.strokeRect(ox + h.x - hsPx, oy + h.y - hsPx, hsPx * 2, hsPx * 2);
    }
  }
  ctx.restore();
}

export function hitTestHandle(l: Layer, px: number, py: number, zoom = 1): HandlePos | null {
  const tol = Math.max(10, 14 / zoom);
  for (const h of getLayerHandles(l)) {
    if (Math.hypot(px - h.x, py - h.y) <= tol) return h;
  }
  return null;
}

export function makeLayerThumbnail(l: Layer, size = 34): string {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d')!;
  if (l.type === 'raster' && l.canvas) {
    const sc = Math.min(size / Math.max(1, l.canvas.width), size / Math.max(1, l.canvas.height));
    const dw = l.canvas.width * sc, dh = l.canvas.height * sc;
    g.drawImage(l.canvas, (size - dw) / 2, (size - dh) / 2, dw, dh);
  } else if (l.type === 'fill') {
    g.fillStyle = l.fill || '#3554f5';
    g.fillRect(0, 0, size, size);
  } else if (l.type === 'text') {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, size, size);
    g.fillStyle = l.color || '#facc15';
    g.font = 'bold 20px system-ui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('T', size / 2, size / 2 + 1);
  } else {
    return '';
  }
  return c.toDataURL('image/png');
}
