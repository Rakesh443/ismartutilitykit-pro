const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export const EQ_FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Podcast Voice': [-6, -3, 0, 2, 1, 0, 2, 3, 2, 0],
  'Bass Boost': [6, 5, 3, 1, 0, 0, 0, 0, 0, 0],
  'Vocal Clarity': [-4, -2, -1, 0, 2, 3, 4, 3, 1, 0],
  Telephone: [-12, -12, -6, 2, 5, 5, 2, -6, -12, -12],
  'Mastering Air': [1, 1, 0, -1, 0, 0, 1, 2, 3, 4],
};

export interface FxSettings {
  eqGains: number[]; // 10 bands, -12..+12 dB
  compEnabled: boolean;
  compThreshold: number; // -40..0 dB
  compRatio: number; // 1..20
  delayMix: number; // 0..0.7
  delayTime: number; // 0.05..0.8 s
  delayFeedback: number; // 0..0.75
  reverbMix: number; // 0..0.7
  gateThresholdDb: number; // -80..-20 (-80 = off)
}

export const defaultFx = (): FxSettings => ({
  eqGains: EQ_PRESETS.Flat.slice(),
  compEnabled: false,
  compThreshold: -18,
  compRatio: 4,
  delayMix: 0,
  delayTime: 0.28,
  delayFeedback: 0.32,
  reverbMix: 0,
  gateThresholdDb: -80,
});

export interface AudioStats {
  duration: number;
  sampleRate: number;
  channels: number;
  peak: number;
  peakDb: number;
  rms: number;
  rmsDb: number;
  crestDb: number;
  estLufs: number;
  clippingSamples: number;
  bpm: number;
  silences: Array<{ start: number; end: number; dur: number }>;
}

export function createAudioContext(): AudioContext {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new Ctx();
}

export function cloneBuffer(ac: BaseAudioContext, src: AudioBuffer, newCh?: Float32Array[]): AudioBuffer {
  const chs = newCh || Array.from({ length: src.numberOfChannels }, (_, c) => src.getChannelData(c).slice());
  const len = Math.max(1, chs[0].length);
  const out = ac.createBuffer(chs.length, len, src.sampleRate);
  chs.forEach((d, c) => out.getChannelData(c).set(d.subarray(0, len)));
  return out;
}

export function generateSampleBuffer(ac: BaseAudioContext, kind: 'beat' | 'chord' | 'sweep' | 'noise'): AudioBuffer {
  const sr = 44100;
  const dur = kind === 'beat' ? 4 : 3;
  const len = sr * dur;
  const buf = ac.createBuffer(kind === 'chord' ? 2 : 1, len, sr);
  const ch0 = buf.getChannelData(0);

  if (kind === 'chord') {
    const ch1 = buf.getChannelData(1);
    const freqs = [261.63, 329.63, 392.0, 523.25];
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.sin((Math.PI * i) / len) ** 0.65;
      let l = 0;
      let r = 0;
      freqs.forEach((f, idx) => {
        l += 0.2 * env * Math.sin(2 * Math.PI * f * t + idx * 0.25);
        r += 0.2 * env * Math.sin(2 * Math.PI * (f * 1.002) * t + idx * 0.55);
      });
      ch0[i] = clamp(l, -1, 1);
      ch1[i] = clamp(r, -1, 1);
    }
  } else if (kind === 'beat') {
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const b = t % 0.5; // 120 BPM
      const kick = Math.exp(-b * 24) * Math.sin(2 * Math.PI * (128 * Math.exp(-b * 14) + 42) * b);
      const snrGate = Math.abs((t % 1.0) - 0.5) < 0.18;
      const snare = snrGate ? Math.exp(-((t % 0.5) * 18)) * (Math.random() * 2 - 1) * 0.35 : 0;
      const hat = (t % 0.25) < 0.03 ? (Math.sin(i * 12.9898) * 43758.5 % 1) * 0.22 : 0;
      ch0[i] = clamp(kick * 0.72 + snare + hat, -1, 1);
    }
  } else if (kind === 'sweep') {
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const f = 140 * Math.pow(2200 / 140, i / len);
      phase += (2 * Math.PI * f) / sr;
      const env = Math.sin((Math.PI * i) / len) ** 0.35;
      ch0[i] = 0.58 * env * Math.sin(phase);
    }
  } else {
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99 * b0 + w * 0.05;
      b1 = 0.96 * b1 + w * 0.08;
      ch0[i] = clamp((b0 + b1) * 1.4, -0.7, 0.7);
    }
  }
  return buf;
}

export function analyzeAudio(buf: AudioBuffer): AudioStats {
  const chs = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const len = buf.length;
  const sr = buf.sampleRate;
  let peak = 0;
  let sumSq = 0;
  let clips = 0;
  const step = Math.max(1, Math.floor(len / 400000));
  let samples = 0;
  for (let i = 0; i < len; i += step) {
    let mono = 0;
    for (let c = 0; c < chs.length; c++) {
      const v = chs[c][i];
      const av = Math.abs(v);
      if (av > peak) peak = av;
      if (av >= 0.999) clips++;
      mono += v;
    }
    mono /= chs.length;
    sumSq += mono * mono;
    samples++;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, samples));
  const peakDb = peak > 1e-6 ? 20 * Math.log10(peak) : -96;
  const rmsDb = rms > 1e-6 ? 20 * Math.log10(rms) : -96;
  const crestDb = peakDb - rmsDb;
  const estLufs = Math.max(-96, rmsDb - 0.691);

  // Silence detection (20 ms windows below -42 dBFS, min 200 ms)
  const win = Math.max(64, Math.floor(sr * 0.02));
  const thresh = Math.pow(10, -42 / 20);
  const silences: Array<{ start: number; end: number; dur: number }> = [];
  let inSil = false;
  let sStart = 0;
  const energyEnv: number[] = [];
  for (let i = 0; i < len; i += win) {
    let e = 0;
    const end = Math.min(len, i + win);
    for (let j = i; j < end; j++) {
      const v = chs[0][j];
      e += v * v;
    }
    const wRms = Math.sqrt(e / Math.max(1, end - i));
    energyEnv.push(wRms);
    if (wRms < thresh && !inSil) { inSil = true; sStart = i / sr; }
    else if (wRms >= thresh && inSil) {
      inSil = false;
      const sEnd = i / sr;
      if (sEnd - sStart >= 0.2) silences.push({ start: round2(sStart), end: round2(sEnd), dur: round2(sEnd - sStart) });
    }
  }
  if (inSil) {
    const sEnd = len / sr;
    if (sEnd - sStart >= 0.2) silences.push({ start: round2(sStart), end: round2(sEnd), dur: round2(sEnd - sStart) });
  }

  // Onset autocorrelation BPM estimate (70..180 BPM)
  const bpm = estimateBpm(energyEnv, sr / win);
  return {
    duration: buf.duration,
    sampleRate: sr,
    channels: chs.length,
    peak,
    peakDb: round2(peakDb),
    rms,
    rmsDb: round2(rmsDb),
    crestDb: round2(crestDb),
    estLufs: round2(estLufs),
    clippingSamples: clips,
    bpm,
    silences,
  };
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

function estimateBpm(env: number[], envRate: number): number {
  if (env.length < 30) return 0;
  const onset = env.map((v, i) => (i === 0 ? 0 : Math.max(0, v - env[i - 1])));
  const minLag = Math.max(2, Math.floor((60 / 180) * envRate));
  const maxLag = Math.min(Math.floor(onset.length / 2), Math.floor((60 / 70) * envRate));
  let bestLag = 0;
  let bestScore = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let score = 0;
    for (let i = 0; i < onset.length - lag; i++) {
      score += onset[i] * onset[i + lag];
    }
    if (score > bestScore) { bestScore = score; bestLag = lag; }
  }
  return bestLag > 0 && bestScore > 1e-4 ? Math.round((60 * envRate) / bestLag) : 0;
}

export function editSelection(
  ac: BaseAudioContext,
  src: AudioBuffer,
  op: 'cut' | 'trim' | 'silence' | 'fadeIn' | 'fadeOut' | 'reverse' | 'normalize' | 'removeDc' | 'stripSilence' | 'gain',
  sStartSec: number,
  sEndSec: number,
  gainDb = 0,
): AudioBuffer {
  const sr = src.sampleRate;
  const i0 = clamp(Math.floor(sStartSec * sr), 0, src.length);
  const i1 = clamp(Math.floor(sEndSec * sr), i0, src.length);
  const hasSel = i1 - i0 > Math.floor(sr * 0.01);
  const r0 = hasSel ? i0 : 0;
  const r1 = hasSel ? i1 : src.length;
  const chs = Array.from({ length: src.numberOfChannels }, (_, c) => src.getChannelData(c).slice());

  if (op === 'cut' && hasSel) {
    const newLen = Math.max(1, src.length - (r1 - r0));
    const next = chs.map((d) => {
      const out = new Float32Array(newLen);
      out.set(d.subarray(0, r0), 0);
      out.set(d.subarray(r1), r0);
      return out;
    });
    return cloneBuffer(ac, src, next);
  }
  if (op === 'trim' && hasSel) {
    const next = chs.map((d) => d.slice(r0, r1));
    return cloneBuffer(ac, src, next);
  }
  if (op === 'silence') {
    chs.forEach((d) => d.fill(0, r0, r1));
    return cloneBuffer(ac, src, chs);
  }
  if (op === 'fadeIn') {
    const span = Math.max(1, r1 - r0);
    chs.forEach((d) => { for (let i = r0; i < r1; i++) d[i] *= (i - r0) / span; });
    return cloneBuffer(ac, src, chs);
  }
  if (op === 'fadeOut') {
    const span = Math.max(1, r1 - r0);
    chs.forEach((d) => { for (let i = r0; i < r1; i++) d[i] *= 1 - (i - r0) / span; });
    return cloneBuffer(ac, src, chs);
  }
  if (op === 'reverse') {
    chs.forEach((d) => {
      let lo = r0;
      let hi = r1 - 1;
      while (lo < hi) {
        const tmp = d[lo]; d[lo] = d[hi]; d[hi] = tmp;
        lo++; hi--;
      }
    });
    return cloneBuffer(ac, src, chs);
  }
  if (op === 'normalize') {
    let peak = 0;
    chs.forEach((d) => { for (let i = r0; i < r1; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } });
    const target = Math.pow(10, -1 / 20); // -1 dBFS
    if (peak > 1e-6) {
      const mul = target / peak;
      chs.forEach((d) => { for (let i = r0; i < r1; i++) d[i] = clamp(d[i] * mul, -1, 1); });
    }
    return cloneBuffer(ac, src, chs);
  }
  if (op === 'removeDc') {
    chs.forEach((d) => {
      let sum = 0;
      for (let i = 0; i < d.length; i++) sum += d[i];
      const mean = sum / Math.max(1, d.length);
      for (let i = 0; i < d.length; i++) d[i] = clamp(d[i] - mean, -1, 1);
    });
    return cloneBuffer(ac, src, chs);
  }
  if (op === 'gain') {
    const mul = Math.pow(10, gainDb / 20);
    chs.forEach((d) => { for (let i = r0; i < r1; i++) d[i] = clamp(d[i] * mul, -1, 1); });
    return cloneBuffer(ac, src, chs);
  }
  if (op === 'stripSilence') {
    const win = Math.max(64, Math.floor(sr * 0.02));
    const thresh = Math.pow(10, -40 / 20);
    const keep: number[] = [];
    for (let i = 0; i < src.length; i += win) {
      const end = Math.min(src.length, i + win);
      let e = 0;
      for (let j = i; j < end; j++) e += chs[0][j] * chs[0][j];
      if (Math.sqrt(e / Math.max(1, end - i)) >= thresh) keep.push(i, end);
    }
    if (!keep.length) return cloneBuffer(ac, src, chs);
    const total = keep.reduce((acc, _, idx) => (idx % 2 === 0 ? acc + (keep[idx + 1] - keep[idx]) : acc), 0);
    const next = chs.map((d) => {
      const out = new Float32Array(Math.max(1, total));
      let pos = 0;
      for (let k = 0; k < keep.length; k += 2) {
        const seg = d.subarray(keep[k], keep[k + 1]);
        out.set(seg, pos);
        pos += seg.length;
      }
      return out;
    });
    return cloneBuffer(ac, src, next);
  }
  return cloneBuffer(ac, src, chs);
}

export async function renderFxChain(src: AudioBuffer, fx: FxSettings): Promise<AudioBuffer> {
  const sr = src.sampleRate;
  const tail = Math.ceil(sr * (fx.reverbMix > 0 ? 1.2 : fx.delayMix > 0 ? fx.delayTime * 3 : 0));
  const off = new OfflineAudioContext(src.numberOfChannels, src.length + tail, sr);

  const source = off.createBufferSource();
  source.buffer = src;
  let node: AudioNode = source;

  // 10-band EQ
  EQ_FREQS.forEach((freq, i) => {
    const g = fx.eqGains[i] ?? 0;
    if (Math.abs(g) < 0.05) return;
    const f = off.createBiquadFilter();
    f.type = i === 0 ? 'lowshelf' : i === EQ_FREQS.length - 1 ? 'highshelf' : 'peaking';
    f.frequency.value = freq;
    f.Q.value = 1.4;
    f.gain.value = g;
    node.connect(f);
    node = f;
  });

  if (fx.compEnabled) {
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = fx.compThreshold;
    comp.ratio.value = fx.compRatio;
    comp.attack.value = 0.01;
    comp.release.value = 0.16;
    node.connect(comp);
    node = comp;
  }

  // Dry / Delay / Reverb parallel bus
  const dry = off.createGain();
  dry.gain.value = 1;
  node.connect(dry);
  dry.connect(off.destination);

  if (fx.delayMix > 0.01) {
    const delay = off.createDelay(1.0);
    delay.delayTime.value = clamp(fx.delayTime, 0.05, 0.9);
    const fb = off.createGain();
    fb.gain.value = clamp(fx.delayFeedback, 0, 0.78);
    const wet = off.createGain();
    wet.gain.value = clamp(fx.delayMix, 0, 0.8);
    node.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(off.destination);
  }

  if (fx.reverbMix > 0.01) {
    const irLen = Math.floor(sr * 1.4);
    const ir = off.createBuffer(2, irLen, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.4);
    }
    const conv = off.createConvolver();
    conv.buffer = ir;
    const wet = off.createGain();
    wet.gain.value = clamp(fx.reverbMix, 0, 0.8);
    node.connect(conv);
    conv.connect(wet);
    wet.connect(off.destination);
  }

  source.start(0);
  const rendered = await off.startRendering();

  // Optional simple noise gate post-pass
  if (fx.gateThresholdDb > -79) {
    const thresh = Math.pow(10, fx.gateThresholdDb / 20);
    const win = Math.max(64, Math.floor(sr * 0.015));
    const chs = Array.from({ length: rendered.numberOfChannels }, (_, c) => rendered.getChannelData(c));
    for (let i = 0; i < rendered.length; i += win) {
      const end = Math.min(rendered.length, i + win);
      let e = 0;
      for (let j = i; j < end; j++) e += chs[0][j] * chs[0][j];
      if (Math.sqrt(e / Math.max(1, end - i)) < thresh) {
        chs.forEach((d) => { for (let j = i; j < end; j++) d[j] *= 0.08; });
      }
    }
  }
  return rendered;
}

export function encodeWav(buf: AudioBuffer, bits: 16 | 24 = 16, targetSr?: number, forceMono = false): Blob {
  const srcSr = buf.sampleRate;
  const sr = targetSr || srcSr;
  const numCh = forceMono ? 1 : Math.min(2, buf.numberOfChannels);
  const ratio = srcSr / sr;
  const outLen = Math.max(1, Math.floor(buf.length / ratio));
  const bps = bits === 24 ? 3 : 2;
  const ab = new ArrayBuffer(44 + outLen * numCh * bps);
  const dv = new DataView(ab);
  const wr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  wr(0, 'RIFF'); dv.setUint32(4, 36 + outLen * numCh * bps, true); wr(8, 'WAVE'); wr(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, numCh, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * numCh * bps, true);
  dv.setUint16(32, numCh * bps, true); dv.setUint16(34, bits, true);
  wr(36, 'data'); dv.setUint32(40, outLen * numCh * bps, true);
  const chs = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  let pos = 44;
  for (let i = 0; i < outLen; i++) {
    const si = Math.min(buf.length - 1, Math.floor(i * ratio));
    for (let c = 0; c < numCh; c++) {
      let v = forceMono ? chs.reduce((s, a) => s + a[si], 0) / chs.length : chs[Math.min(c, chs.length - 1)][si];
      v = clamp(v, -1, 1);
      if (bits === 24) {
        const val = Math.round(v < 0 ? v * 0x800000 : v * 0x7fffff);
        dv.setUint8(pos, val & 255); dv.setUint8(pos + 1, (val >> 8) & 255); dv.setUint8(pos + 2, (val >> 16) & 255);
        pos += 3;
      } else {
        dv.setInt16(pos, v < 0 ? v * 0x8000 : v * 0x7fff, true);
        pos += 2;
      }
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function floatToInt16(src: Float32Array, ratio: number, outLen: number): Int16Array {
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const si = Math.min(src.length - 1, Math.floor(i * ratio));
    const v = clamp(src[si], -1, 1);
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return out;
}

export async function encodeMp3(buf: AudioBuffer, kbps: 128 | 192 | 256 | 320 = 192, targetSr?: number, forceMono = false): Promise<Blob> {
  const lame = await import('@breezystack/lamejs');
  const sr = targetSr || buf.sampleRate;
  const numCh = forceMono ? 1 : Math.min(2, buf.numberOfChannels);
  const ratio = buf.sampleRate / sr;
  const outLen = Math.max(1, Math.floor(buf.length / ratio));
  const encoder = new lame.Mp3Encoder(numCh, sr, kbps);
  const left = floatToInt16(buf.getChannelData(0), ratio, outLen);
  const right = numCh === 2 ? floatToInt16(buf.getChannelData(Math.min(1, buf.numberOfChannels - 1)), ratio, outLen) : undefined;
  const chunks: Uint8Array[] = [];
  const blockSize = 1152;
  for (let i = 0; i < outLen; i += blockSize) {
    const l = left.subarray(i, i + blockSize);
    const r = right ? right.subarray(i, i + blockSize) : undefined;
    const enc = encoder.encodeBuffer(l, r);
    if (enc.length > 0) chunks.push(new Uint8Array(enc));
  }
  const end = encoder.flush();
  if (end.length > 0) chunks.push(new Uint8Array(end));
  return new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
}
