import { isFormula, SheetEvaluator } from './formula';
import type {
  ChartConfig,
  ChartPalette,
  ColumnProfile,
  ColumnType,
  JoinConfig,
  PivotAgg,
  PivotResult,
  Sheet,
} from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$|^\d{1,2}\/\d{1,2}\/\d{2,4}$/;
const BOOL_RE = /^(true|false|yes|no)$/i;

function parseNum(v: string): number {
  const s = String(v ?? '').trim().replace(/,/g, '');
  if (!s) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function quantile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function inferColumnType(rawValues: string[], evalValues: string[]): ColumnType {
  if (rawValues.some((v) => isFormula(v))) return 'formula';
  const nonEmpty = evalValues.map((v) => v.trim()).filter((v) => v !== '' && !v.startsWith('#'));
  if (!nonEmpty.length) return 'empty';
  const n = nonEmpty.length;
  if (nonEmpty.filter((v) => Number.isFinite(parseNum(v))).length / n >= 0.85) return 'number';
  if (nonEmpty.filter((v) => BOOL_RE.test(v)).length / n >= 0.85) return 'boolean';
  if (nonEmpty.filter((v) => DATE_RE.test(v)).length / n >= 0.8) return 'date';
  if (nonEmpty.filter((v) => EMAIL_RE.test(v)).length / n >= 0.75) return 'email';
  if (nonEmpty.filter((v) => URL_RE.test(v)).length / n >= 0.75) return 'url';
  return 'text';
}

export function profileSheet(sheet: Sheet): { profiles: ColumnProfile[]; duplicateRows: number; completeness: number } {
  const evalMatrix = new SheetEvaluator(sheet).evalAll();
  const totalRows = sheet.rows.length;
  const rowKeys = new Set<string>();
  let dupes = 0;
  let filledCells = 0;
  const totalCells = Math.max(1, totalRows * sheet.headers.length);

  evalMatrix.forEach((r) => {
    const k = JSON.stringify(r);
    if (rowKeys.has(k)) dupes++;
    else rowKeys.add(k);
    r.forEach((c) => { if (String(c ?? '').trim() !== '') filledCells++; });
  });

  const profiles: ColumnProfile[] = sheet.headers.map((name, cIdx) => {
    const rawVals = sheet.rows.map((r) => r[cIdx] ?? '');
    const evalVals = evalMatrix.map((r) => r[cIdx] ?? '');
    const nonEmpty = evalVals.map((v) => v.trim()).filter(Boolean);
    const nullCount = totalRows - nonEmpty.length;
    const freq = new Map<string, number>();
    let minLen = Infinity;
    let maxLen = 0;
    nonEmpty.forEach((v) => {
      freq.set(v, (freq.get(v) ?? 0) + 1);
      if (v.length < minLen) minLen = v.length;
      if (v.length > maxLen) maxLen = v.length;
    });

    const type = inferColumnType(rawVals, evalVals);
    const profile: ColumnProfile = {
      index: cIdx,
      name,
      type,
      total: totalRows,
      nonNull: nonEmpty.length,
      nullCount,
      nullPct: totalRows ? Math.round((nullCount / totalRows) * 1000) / 10 : 0,
      uniqueCount: freq.size,
      minLen: nonEmpty.length ? minLen : 0,
      maxLen: nonEmpty.length ? maxLen : 0,
      topValues: [...freq.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([value, count]) => ({ value, count, pct: nonEmpty.length ? Math.round((count / nonEmpty.length) * 100) : 0 })),
    };

    const nums = evalVals.map(parseNum).filter((n) => Number.isFinite(n));
    if (nums.length > 0 && (type === 'number' || type === 'formula')) {
      const sorted = [...nums].sort((a, b) => a - b);
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
      const q1 = quantile(sorted, 0.25);
      const q3 = quantile(sorted, 0.75);
      const iqr = q3 - q1;
      const lo = q1 - 1.5 * iqr;
      const hi = q3 + 1.5 * iqr;
      profile.numMin = sorted[0];
      profile.numMax = sorted[sorted.length - 1];
      profile.numMean = Math.round(mean * 100) / 100;
      profile.numMedian = Math.round(quantile(sorted, 0.5) * 100) / 100;
      profile.numStd = Math.round(Math.sqrt(variance) * 100) / 100;
      profile.q1 = Math.round(q1 * 100) / 100;
      profile.q3 = Math.round(q3 * 100) / 100;
      profile.outlierCount = iqr > 0 ? nums.filter((x) => x < lo || x > hi).length : 0;
    }

    if (type === 'email') profile.invalidCount = nonEmpty.filter((v) => !EMAIL_RE.test(v)).length;
    if (type === 'url') profile.invalidCount = nonEmpty.filter((v) => !URL_RE.test(v)).length;
    if (type === 'date') profile.invalidCount = nonEmpty.filter((v) => !DATE_RE.test(v)).length;
    return profile;
  });

  return {
    profiles,
    duplicateRows: dupes,
    completeness: Math.round((filledCells / totalCells) * 1000) / 10,
  };
}

function aggregate(vals: string[], agg: PivotAgg): number {
  if (agg === 'count') return vals.length;
  if (agg === 'distinct') return new Set(vals.filter((v) => v !== '')).size;
  const nums = vals.map(parseNum).filter((n) => Number.isFinite(n));
  if (!nums.length) return 0;
  if (agg === 'sum') return Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
  if (agg === 'avg') return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
  if (agg === 'min') return Math.min(...nums);
  if (agg === 'max') return Math.max(...nums);
  const sorted = [...nums].sort((a, b) => a - b);
  return Math.round(quantile(sorted, 0.5) * 100) / 100;
}

export function buildPivot(sheet: Sheet, rowCol: number, colCol: number, valCol: number, agg: PivotAgg): PivotResult {
  const evalMatrix = new SheetEvaluator(sheet).evalAll();
  const buckets = new Map<string, string[]>();
  const rowSet = new Set<string>();
  const colSet = new Set<string>();

  for (const r of evalMatrix) {
    const rk = (r[rowCol] || '').trim() || '(blank)';
    const ck = colCol >= 0 ? ((r[colCol] || '').trim() || '(blank)') : 'Total';
    rowSet.add(rk);
    colSet.add(ck);
    const key = `${rk}\u0000${ck}`;
    const arr = buckets.get(key) ?? [];
    arr.push(r[valCol] ?? '');
    buckets.set(key, arr);
  }

  const rowKeys = [...rowSet].sort();
  const colKeys = [...colSet].sort();
  let maxCell = -Infinity;
  let minCell = Infinity;

  const matrix = rowKeys.map((rk) =>
    colKeys.map((ck) => {
      const vals = buckets.get(`${rk}\u0000${ck}`) ?? [];
      const n = vals.length ? aggregate(vals, agg) : 0;
      if (n > maxCell) maxCell = n;
      if (n < minCell) minCell = n;
      return n;
    }),
  );

  const rowTotals = rowKeys.map((rk) => {
    const vals = colKeys.flatMap((ck) => buckets.get(`${rk}\u0000${ck}`) ?? []);
    return vals.length ? aggregate(vals, agg) : 0;
  });
  const colTotals = colKeys.map((ck) => {
    const vals = rowKeys.flatMap((rk) => buckets.get(`${rk}\u0000${ck}`) ?? []);
    return vals.length ? aggregate(vals, agg) : 0;
  });
  const grandTotal = evalMatrix.length ? aggregate(evalMatrix.map((r) => r[valCol] ?? ''), agg) : 0;

  return {
    rowKeys,
    colKeys,
    matrix,
    rowTotals,
    colTotals,
    grandTotal,
    maxCell: Number.isFinite(maxCell) ? maxCell : 0,
    minCell: Number.isFinite(minCell) ? minCell : 0,
  };
}

export function performJoin(left: Sheet, right: Sheet, cfg: JoinConfig): Sheet {
  const leftEval = new SheetEvaluator(left).evalAll();
  const rightEval = new SheetEvaluator(right).evalAll();
  const norm = (s: string) => (cfg.caseInsensitive ? s.trim().toLowerCase() : s.trim());

  const rIndex = new Map<string, number[]>();
  rightEval.forEach((r, idx) => {
    const k = norm(r[cfg.rightKey] ?? '');
    const arr = rIndex.get(k) ?? [];
    arr.push(idx);
    rIndex.set(k, arr);
  });

  const leftSet = new Set(left.headers.map((h) => h.toLowerCase()));
  const rightOutIndices = right.headers.map((_, i) => i).filter((i) => i !== cfg.rightKey);
  const outHeaders = [
    ...left.headers,
    ...rightOutIndices.map((i) => (leftSet.has(right.headers[i].toLowerCase()) ? `${right.name}_${right.headers[i]}` : right.headers[i])),
  ];

  const matchedRight = new Set<number>();
  const outRows: string[][] = [];

  leftEval.forEach((lr) => {
    const k = norm(lr[cfg.leftKey] ?? '');
    const matches = rIndex.get(k) ?? [];
    if (matches.length > 0) {
      for (const ri of matches) {
        matchedRight.add(ri);
        outRows.push([...lr, ...rightOutIndices.map((ci) => rightEval[ri][ci] ?? '')]);
      }
    } else if (cfg.kind === 'left' || cfg.kind === 'full') {
      outRows.push([...lr, ...rightOutIndices.map(() => '')]);
    }
  });

  if (cfg.kind === 'right' || cfg.kind === 'full') {
    rightEval.forEach((rr, ri) => {
      if (matchedRight.has(ri)) return;
      const blankLeft = left.headers.map((_, li) => (li === cfg.leftKey ? (rr[cfg.rightKey] ?? '') : ''));
      outRows.push([...blankLeft, ...rightOutIndices.map((ci) => rr[ci] ?? '')]);
    });
  }

  return {
    id: `sheet_join_${Date.now()}`,
    name: cfg.outputName.trim() || `${left.name}_join_${right.name}`,
    headers: outHeaders,
    rows: outRows,
  };
}

export function maskPiiValue(value: string): string {
  let s = value;
  // Email
  s = s.replace(/\b([A-Za-z0-9._%+-])([A-Za-z0-9._%+-]*)(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, '$1***$3');
  // IPv4
  s = s.replace(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g, '$1.***.***.$4');
  // Card / phone / long digits (10+ digits)
  s = s.replace(/\b\d[\d\s-]{8,}\d\b/g, (m) => {
    const digits = m.replace(/\D/g, '');
    return `****-****-${digits.slice(-4)}`;
  });
  return s;
}

const PALETTES: Record<ChartPalette, string[]> = {
  cobalt: ['#2563eb', '#0ea5e9', '#6366f1', '#14b8a6', '#f59e0b', '#ec4899', '#8b5cf6', '#10b981'],
  emerald: ['#059669', '#10b981', '#14b8a6', '#0ea5e9', '#84cc16', '#f59e0b', '#6366f1', '#f97316'],
  sunset: ['#e11d48', '#f97316', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#84cc16', '#475569'],
  slate: ['#0f172a', '#334155', '#475569', '#64748b', '#2563eb', '#0ea5e9', '#94a3b8', '#cbd5e1'],
};

const svgEsc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtShort = (n: number): string => {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n * 100) / 100);
};

export function renderChartSvg(sheet: Sheet, cfg: ChartConfig): string {
  const evalMatrix = new SheetEvaluator(sheet).evalAll();
  const colors = PALETTES[cfg.palette];
  const W = 760;
  const H = 390;
  const xName = sheet.headers[cfg.xCol] || 'Category';
  const yName = sheet.headers[cfg.yCol] || 'Value';

  if (cfg.kind === 'scatter') {
    const pts = evalMatrix
      .map((r, i) => ({ x: parseNum(r[cfg.xCol] ?? ''), y: parseNum(r[cfg.yCol] ?? ''), label: r[0] || `Row ${i + 1}` }))
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    if (!pts.length) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff" rx="8"/><text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#64748b" font-size="14" font-family="system-ui,sans-serif">Select two numeric columns for Scatter plot.</text></svg>`;
    }
    const padL = 62, padR = 26, padT = 40, padB = 56;
    const pw = W - padL - padR, ph = H - padT - padB;
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const spanX = maxX - minX || 1, spanY = maxY - minY || 1;
    const circles = pts
      .map((p, i) => {
        const cx = padL + ((p.x - minX) / spanX) * pw;
        const cy = padT + ph - ((p.y - minY) / spanY) * ph;
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="${colors[i % colors.length]}" fill-opacity="0.82" stroke="#fff" stroke-width="1.5"><title>${svgEsc(`${p.label}: (${p.x}, ${p.y})`)}</title></circle>`;
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui,sans-serif">
      <rect width="${W}" height="${H}" fill="#ffffff" rx="8"/>
      <text x="${padL}" y="24" font-size="14" font-weight="700" fill="#0f172a">${svgEsc(`${yName} vs ${xName}`)}</text>
      <line x1="${padL}" y1="${padT + ph}" x2="${padL + pw}" y2="${padT + ph}" stroke="#cbd5e1"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + ph}" stroke="#cbd5e1"/>
      <text x="${padL - 8}" y="${padT + 8}" text-anchor="end" font-size="11" fill="#64748b">${fmtShort(maxY)}</text>
      <text x="${padL - 8}" y="${padT + ph}" text-anchor="end" font-size="11" fill="#64748b">${fmtShort(minY)}</text>
      <text x="${padL}" y="${padT + ph + 18}" font-size="11" fill="#64748b">${fmtShort(minX)}</text>
      <text x="${padL + pw}" y="${padT + ph + 18}" text-anchor="end" font-size="11" fill="#64748b">${fmtShort(maxX)}</text>
      <text x="${padL + pw / 2}" y="${H - 12}" text-anchor="middle" font-size="12" fill="#334155">${svgEsc(xName)}</text>
      ${circles}
    </svg>`;
  }

  let series: Array<{ label: string; value: number }> = [];
  if (cfg.kind === 'histogram') {
    const nums = evalMatrix.map((r) => parseNum(r[cfg.yCol] ?? '')).filter((n) => Number.isFinite(n));
    if (!nums.length) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff" rx="8"/><text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#64748b" font-size="14" font-family="system-ui,sans-serif">Select a numeric Y column for Histogram.</text></svg>`;
    }
    const min = Math.min(...nums), max = Math.max(...nums);
    const bins = Math.min(12, Math.max(4, Math.ceil(Math.sqrt(nums.length))));
    const step = (max - min) / bins || 1;
    const counts = new Array(bins).fill(0);
    nums.forEach((n) => {
      const idx = Math.min(bins - 1, Math.floor((n - min) / step));
      counts[idx]++;
    });
    series = counts.map((cnt, i) => ({ label: `${fmtShort(min + i * step)}–${fmtShort(min + (i + 1) * step)}`, value: cnt }));
  } else {
    const groups = new Map<string, string[]>();
    evalMatrix.forEach((r) => {
      const k = (r[cfg.xCol] || '').trim() || '(blank)';
      const arr = groups.get(k) ?? [];
      arr.push(r[cfg.yCol] ?? '');
      groups.set(k, arr);
    });
    series = [...groups.entries()].map(([label, vals]) => ({
      label,
      value: aggregate(vals, cfg.agg),
    }));
    if (cfg.sortDesc) series.sort((a, b) => b.value - a.value);
    series = series.slice(0, Math.max(2, cfg.limit));
  }

  if (!series.length) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff" rx="8"/><text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#64748b" font-size="14" font-family="system-ui,sans-serif">No data to chart.</text></svg>`;
  }

  if (cfg.kind === 'donut') {
    const total = series.reduce((a, b) => a + Math.max(0, b.value), 0) || 1;
    const cx = 230, cy = 205, R = 128, rIn = 64;
    let angle = -Math.PI / 2;
    const slices = series.map((d, i) => {
      const frac = Math.max(0, d.value) / total;
      const nextAngle = angle + frac * Math.PI * 2;
      const large = frac > 0.5 ? 1 : 0;
      const x1 = cx + R * Math.cos(angle), y1 = cy + R * Math.sin(angle);
      const x2 = cx + R * Math.cos(nextAngle), y2 = cy + R * Math.sin(nextAngle);
      const x3 = cx + rIn * Math.cos(nextAngle), y3 = cy + rIn * Math.sin(nextAngle);
      const x4 = cx + rIn * Math.cos(angle), y4 = cy + rIn * Math.sin(angle);
      const path = frac >= 0.9999
        ? `M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R} Z`
        : `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rIn} ${rIn} 0 ${large} 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
      angle = nextAngle;
      return `<path d="${path}" fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="2"><title>${svgEsc(`${d.label}: ${fmtShort(d.value)} (${(frac * 100).toFixed(1)}%)`)}</title></path>`;
    }).join('');
    const legend = series.slice(0, 10).map((d, i) => {
      const ly = 64 + i * 28;
      const pct = ((Math.max(0, d.value) / total) * 100).toFixed(1);
      return `<rect x="410" y="${ly}" width="12" height="12" rx="3" fill="${colors[i % colors.length]}"/>
        <text x="430" y="${ly + 10}" font-size="12" fill="#0f172a">${svgEsc(d.label.slice(0, 22))}</text>
        <text x="728" y="${ly + 10}" text-anchor="end" font-size="12" font-weight="600" fill="#475569">${fmtShort(d.value)} (${pct}%)</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui,sans-serif">
      <rect width="${W}" height="${H}" fill="#ffffff" rx="8"/>
      <text x="24" y="28" font-size="14" font-weight="700" fill="#0f172a">${svgEsc(`${cfg.agg.toUpperCase()} of ${yName} by ${xName}`)}</text>
      ${slices}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="11" fill="#64748b">TOTAL</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="18" font-weight="800" fill="#0f172a">${fmtShort(total)}</text>
      ${legend}
    </svg>`;
  }

  if (cfg.kind === 'hbar') {
    const padL = 148, padR = 64, padT = 42, padB = 28;
    const pw = W - padL - padR, ph = H - padT - padB;
    const maxV = Math.max(1e-9, ...series.map((d) => Math.max(0, d.value)));
    const rowH = ph / series.length;
    const bars = series.map((d, i) => {
      const bw = Math.max(2, (Math.max(0, d.value) / maxV) * pw);
      const y = padT + i * rowH + rowH * 0.16;
      const bh = Math.max(8, rowH * 0.68);
      return `<text x="${padL - 8}" y="${(y + bh / 2 + 4).toFixed(1)}" text-anchor="end" font-size="11.5" fill="#334155">${svgEsc(d.label.slice(0, 18))}</text>
        <rect x="${padL}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${colors[i % colors.length]}"><title>${svgEsc(`${d.label}: ${fmtShort(d.value)}`)}</title></rect>
        <text x="${(padL + bw + 6).toFixed(1)}" y="${(y + bh / 2 + 4).toFixed(1)}" font-size="11" font-weight="600" fill="#0f172a">${fmtShort(d.value)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui,sans-serif">
      <rect width="${W}" height="${H}" fill="#ffffff" rx="8"/>
      <text x="20" y="25" font-size="14" font-weight="700" fill="#0f172a">${svgEsc(`${cfg.agg.toUpperCase()} of ${yName} by ${xName}`)}</text>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + ph}" stroke="#cbd5e1"/>
      ${bars}
    </svg>`;
  }

  // Vertical Bar / Histogram / Line / Area
  const padL = 64, padR = 24, padT = 44, padB = 64;
  const pw = W - padL - padR, ph = H - padT - padB;
  const maxV = Math.max(1e-9, ...series.map((d) => Math.max(0, d.value)));
  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const gy = padT + ph - f * ph;
      return `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${padL + pw}" y2="${gy.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="${f === 0 ? '' : '3,3'}"/>
        <text x="${padL - 8}" y="${(gy + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b">${fmtShort(maxV * f)}</text>`;
    })
    .join('');

  let body = '';
  const step = pw / series.length;
  if (cfg.kind === 'line' || cfg.kind === 'area') {
    const pts = series.map((d, i) => ({
      x: padL + i * step + step / 2,
      y: padT + ph - (Math.max(0, d.value) / maxV) * ph,
      d,
    }));
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + ph).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + ph).toFixed(1)} Z`;
    body = `${cfg.kind === 'area' ? `<path d="${areaPath}" fill="${colors[0]}" fill-opacity="0.18"/>` : ''}
      <path d="${linePath}" fill="none" stroke="${colors[0]}" stroke-width="2.5" stroke-linejoin="round"/>
      ${pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#fff" stroke="${colors[0]}" stroke-width="2"><title>${svgEsc(`${p.d.label}: ${fmtShort(p.d.value)}`)}</title></circle>`).join('')}`;
  } else {
    body = series
      .map((d, i) => {
        const bw = Math.max(8, step * 0.68);
        const x = padL + i * step + (step - bw) / 2;
        const bh = Math.max(1, (Math.max(0, d.value) / maxV) * ph);
        const y = padT + ph - bh;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${cfg.kind === 'histogram' ? colors[0] : colors[i % colors.length]}"><title>${svgEsc(`${d.label}: ${fmtShort(d.value)}`)}</title></rect>
          <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155">${fmtShort(d.value)}</text>`;
      })
      .join('');
  }

  const labels = series
    .map((d, i) => {
      const lx = padL + i * step + step / 2;
      const text = d.label.length > 12 ? `${d.label.slice(0, 11)}…` : d.label;
      return `<text x="${lx.toFixed(1)}" y="${padT + ph + 18}" text-anchor="middle" font-size="10.5" fill="#475569" transform="rotate(${series.length > 7 ? -26 : 0} ${lx.toFixed(1)} ${padT + ph + 18})">${svgEsc(text)}</text>`;
    })
    .join('');

  const title = cfg.kind === 'histogram' ? `Distribution of ${yName}` : `${cfg.agg.toUpperCase()} of ${yName} by ${xName}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui,sans-serif">
    <rect width="${W}" height="${H}" fill="#ffffff" rx="8"/>
    <text x="${padL}" y="25" font-size="14" font-weight="700" fill="#0f172a">${svgEsc(title)}</text>
    ${gridLines}
    ${body}
    ${labels}
  </svg>`;
}

export async function svgStringToPngBlob(svg: string, scale = 2): Promise<Blob> {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG rasterization failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = (img.naturalWidth || 760) * scale;
    canvas.height = (img.naturalHeight || 390) * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
