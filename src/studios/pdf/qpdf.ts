export interface QpdfEncryptOptions {
  userPass: string;
  ownerPass: string;
  allowPrint: boolean;
  allowModify: boolean;
  allowExtract: boolean;
  allowAnnot: boolean;
  keyBits?: 256 | 128;
}

export interface QpdfOptimizeOptions {
  linearize: boolean;
  recompressStreams: boolean;
  objectStreams: boolean;
}

export interface QpdfCheckResult {
  ok: boolean;
  exitCode: number;
  pdfVersion: string;
  encrypted: boolean;
  linearized: boolean;
  output: string;
}

interface QpdfRuntime {
  callMain: (args: string[]) => number;
  FS: {
    writeFile: (path: string, data: Uint8Array) => void;
    readFile: (path: string) => Uint8Array;
    unlink: (path: string) => void;
    analyzePath?: (path: string) => { exists: boolean };
  };
}

let cachedModPromise: Promise<(opts: Record<string, unknown>) => Promise<QpdfRuntime>> | null = null;

async function loadQpdfFactory(): Promise<(opts: Record<string, unknown>) => Promise<QpdfRuntime>> {
  if (!cachedModPromise) {
    cachedModPromise = import('@neslinesli93/qpdf-wasm').then((mod) => {
      const fn = (mod.default || mod) as unknown as (opts: Record<string, unknown>) => Promise<QpdfRuntime>;
      return fn;
    }).catch((err) => {
      cachedModPromise = null;
      throw err;
    });
  }
  return cachedModPromise;
}

async function runQpdf(
  inputBytes: Uint8Array | null,
  argsBuilder: (inPath: string, outPath: string) => string[],
  readOutput = true,
): Promise<{ exitCode: number; bytes: Uint8Array | null; stdout: string; stderr: string }> {
  const createQpdf = await loadQpdfFactory();
  const outLines: string[] = [];
  const errLines: string[] = [];
  const qpdf = await createQpdf({
    locateFile: () => './vendor/qpdf.wasm',
    print: (txt: string) => outLines.push(txt),
    printErr: (txt: string) => errLines.push(txt),
    noInitialRun: true,
  });

  const inPath = '/in.pdf';
  const outPath = '/out.pdf';
  if (inputBytes) {
    qpdf.FS.writeFile(inPath, inputBytes);
  }

  let exitCode = 0;
  try {
    exitCode = qpdf.callMain(argsBuilder(inPath, outPath));
  } catch (err) {
    // Emscripten throws ExitStatus on non-zero exit
    if (err && typeof err === 'object' && 'status' in err && typeof (err as { status: unknown }).status === 'number') {
      exitCode = (err as { status: number }).status;
    } else {
      errLines.push(err instanceof Error ? err.message : String(err));
      exitCode = 1;
    }
  }

  let bytes: Uint8Array | null = null;
  if (readOutput) {
    try {
      bytes = qpdf.FS.readFile(outPath);
      if (bytes && bytes.byteLength > 0) {
        bytes = new Uint8Array(bytes); // detach from WASM linear memory
      }
    } catch {
      bytes = null;
    }
  }

  try { qpdf.FS.unlink(inPath); } catch {}
  try { qpdf.FS.unlink(outPath); } catch {}

  return {
    exitCode,
    bytes,
    stdout: outLines.join('\n').trim(),
    stderr: errLines.join('\n').trim(),
  };
}

/** Encrypt PDF with true ISO 32000-2 AES-256 (or 128-bit) via QPDF WASM. */
export async function qpdfEncrypt(inputBytes: Uint8Array, opts: QpdfEncryptOptions): Promise<Uint8Array> {
  const user = opts.userPass || '';
  const owner = opts.ownerPass || opts.userPass || '';
  if (!user && !owner) throw new Error('Enter at least a User or Owner password.');
  const bits = opts.keyBits === 128 ? '128' : '256';
  const args = (inP: string, outP: string) => [
    '--encrypt',
    user,
    owner,
    bits,
    `--print=${opts.allowPrint ? 'full' : 'none'}`,
    `--modify=${opts.allowModify ? 'all' : 'none'}`,
    `--extract=${opts.allowExtract ? 'y' : 'n'}`,
    `--annotate=${opts.allowAnnot ? 'y' : 'n'}`,
    '--',
    inP,
    outP,
  ];
  const res = await runQpdf(inputBytes, args, true);
  if (!res.bytes || res.bytes.byteLength < 64) {
    throw new Error(res.stderr || `QPDF encrypt failed (exit ${res.exitCode})`);
  }
  return res.bytes;
}

/** Losslessly decrypt password-protected PDF (RC4-40/128, AES-128, AES-256) via QPDF WASM. */
export async function qpdfDecrypt(inputBytes: Uint8Array, password: string): Promise<Uint8Array> {
  const res = await runQpdf(
    inputBytes,
    (inP, outP) => [`--password=${password}`, '--decrypt', inP, outP],
    true,
  );
  if (!res.bytes || res.bytes.byteLength < 64) {
    throw new Error(res.stderr || 'Wrong password or unsupported encryption.');
  }
  return res.bytes;
}

/** Optimize PDF structure: Fast Web View linearization + deflate recompression + object streams. */
export async function qpdfOptimize(inputBytes: Uint8Array, opts: QpdfOptimizeOptions): Promise<Uint8Array> {
  const res = await runQpdf(
    inputBytes,
    (inP, outP) => {
      const a: string[] = [];
      if (opts.recompressStreams) {
        a.push('--compress-streams=y', '--recompress-flate', '--compression-level=9');
      }
      if (opts.objectStreams) {
        a.push('--object-streams=generate');
      }
      if (opts.linearize) {
        a.push('--linearize');
      }
      a.push(inP, outP);
      return a;
    },
    true,
  );
  if (!res.bytes || res.bytes.byteLength < 64) {
    throw new Error(res.stderr || `QPDF optimize failed (exit ${res.exitCode})`);
  }
  return res.bytes;
}

/** Repair damaged xref/object tables via QPDF WASM rewrite. */
export async function qpdfRepair(inputBytes: Uint8Array): Promise<{ bytes: Uint8Array; log: string }> {
  const res = await runQpdf(inputBytes, (inP, outP) => [inP, outP], true);
  if (!res.bytes || res.bytes.byteLength < 64) {
    throw new Error(res.stderr || `QPDF repair failed (exit ${res.exitCode})`);
  }
  return { bytes: res.bytes, log: [res.stdout, res.stderr].filter(Boolean).join('\n') || 'Rewrote PDF cleanly with no warnings.' };
}

/** Inspect PDF structure, version, encryption, and linearization via `qpdf --check`. */
export async function qpdfCheck(inputBytes: Uint8Array): Promise<QpdfCheckResult> {
  const res = await runQpdf(inputBytes, (inP) => ['--check', inP], false);
  const combined = [res.stdout, res.stderr].filter(Boolean).join('\n');
  const verMatch = combined.match(/PDF Version:\s*([\d.]+)/i);
  const pwNeeded = /invalid password|password is required/i.test(combined);
  const encrypted = pwNeeded || (/File is encrypted/i.test(combined) && !/File is not encrypted/i.test(combined));
  const linearized = /File is linearized/i.test(combined) && !/File is not linearized/i.test(combined);
  return {
    ok: res.exitCode === 0,
    exitCode: res.exitCode,
    pdfVersion: verMatch ? verMatch[1] : 'unknown',
    encrypted,
    linearized,
    output: combined || (pwNeeded ? 'File is encrypted (enter password in Sec tab to unlock).' : 'No diagnostic output.'),
  };
}
