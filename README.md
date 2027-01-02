# iSmartUtilityKit Pro

> **Next-generation, unconstrained web utility platform** — migrated from [iSmartUtilityKit Classic v4.1](https://github.com/Rakesh443/ismartutilitykit) (`160` offline tools, `8` Pro Workbenches, HTML Page Builder & HTML File Editor).

**Status:** **🎉 ALL 8 OF 8 Pro Studios upgraded to v5.0!** — **Photo Studio Pro v5.0 (Phases 1–5)**, **PDF Studio Pro v5.0**, **Data & Spreadsheet Studio Pro v5.0**, **Developer Workbench Pro v5.0**, **Audio Studio Pro v5.0 (DAW)**, **Video & GIF Studio Pro v5.0**, **Design & CSS Studio Pro v5.0**, & **Security & File Lab Pro v5.0** (`main`: Photo v5; `qa`: Photo + PDF + Data + Dev v5; `dev`: **all 8 v5 studios!**) — built on **Vite 8 + TypeScript 7** with lazy WASM/codec engines (`ag-psd`, `libheif-js`, `utif2`, `exifr`, `pica`, `@jsquash/*`, `flashraw`, `@neslinesli93/qpdf-wasm`, `sql.js`, `exceljs`, `papaparse`, `prettier` v3, `ajv` 8, `js-yaml`, `diff` v10, `@breezystack/lamejs`, `@huggingface/transformers`, `@ffmpeg/ffmpeg`, **`culori` v4**, **`@noble/hashes` / `ciphers` / `curves`**). Firebase Hosting (`firebase.json`) & Cloud Run (`server.js`) configs are ready.

---

## Vision: Classic vs. Pro

| Aspect | iSmartUtilityKit Classic | iSmartUtilityKit Pro (Planned) |
| --- | --- | --- |
| **Runtime constraint** | Strictly offline, zero runtime CDNs, single HTML file | Lazy-loaded modular bundles, WASM engines, CDN/npm libraries & optional cloud APIs |
| **Bundle budget** | Kept compact (~3.8 MB full file) | Code-split per tool — heavy engines (`ffmpeg.wasm`, `DuckDB-WASM`, `Monaco`) load only on demand |
| **Heavy formats** | Excludes HEIC, XLSX, RAR/7z, MP4 transcode, full OCR | Full native support for HEIC/RAW/TIFF, `.xlsx`/`.pptx`/`.docx`, 7z/RAR/TAR, MP4/MKV/MP3/FLAC, OCR & PDF/A |
| **AI & smart workflows** | Deterministic JS only | Optional WebGPU local AI (`Transformers.js`) & BYO-key cloud AI (OpenAI/Gemini/Anthropic) |
| **Networking & collaboration** | No proxy / no sync (`localStorage` only) | Optional CORS-free API relay, cloud drafts, shareable links & multi-device sync |
| **Data privacy** | 100% in-browser RAM | Local-first by default; cloud/AI endpoints strictly opt-in |

---

## Planned Architecture Upgrade

1. **Modular Build System:** Migrate from global script tags to **Vite + TypeScript** with route-level lazy chunking (`import()`) so initial page load stays instant even with 50+ heavy libraries.
2. **Web Workers & Multithreaded WASM:** Move encoding, OCR, PDF processing, SQL queries, and image/audio DSP off the main UI thread using **Web Workers** and `COOP`/`COEP` (`SharedArrayBuffer`) headers.
3. **Unified State & Plugin Registry:** Typed tool registry, shared file-session bus (open one asset once and chain across studios), and IndexedDB storage (replacing the ~5 MB `localStorage` ceiling).
4. **Optional Backend / Edge Layer:** Lightweight serverless/container endpoints only where browsers cannot run alone (CORS-free API proxy for REST/SOAP/GraphQL/gRPC testing, LibreOffice/Pandoc conversions, cloud sync & Auth, share links).
5. **PWA + Desktop Packaging (Optional):** Installable Progressive Web App with selective engine caching, plus optional Tauri/Electron desktop wrapper.

---

## Planned Upgrades by Category & Libraries

### 1. Media, Video & Audio Studios
- **Video Transcoder & Editor (`ffmpeg.wasm` + WebCodecs):** Full **MP4 / MKV / MOV / AVI / WebM** conversion, H.264/H.265/VP9/AV1 compression, trim/concat, resolution/FPS resize, burn-in SRT/VTT subtitles, mute/replace audio, watermark overlay, HLS preview & lossless remuxing.
- **Audio DAW & Voice Lab (`wavesurfer.js`, `Tone.js`, `lamejs`, `ffmpeg.wasm`):** Multi-track timeline, MP3/AAC/OGG/FLAC/OPUS encoding & decoding, real-time parametric EQ/compressor/limiter/pitch-shift, noise suppression, BPM/key detection, and **Whisper WASM** auto-transcription & subtitle generation.
- **Screen / Cam / Whiteboard Recorder Pro:** Picture-in-picture layout composer, MP4 export, virtual background blur (`MediaPipe`), and live captioning.

### 2. Images, Photo & Graphics Studios
- **Photoshop-Class Canvas Engine (`Fabric.js` / `Konva.js` / `PixiJS`):** Hardware-accelerated GPU canvas, non-destructive adjustment layers, vector shape/pen Bezier paths, layer masks, smart snapping guides, typography kerning & PSD import (`ag-psd`).
- **Next-Gen Codec Suite (`libheif-js`, `@jsquash/*`, `UTIF.js`, `pica`):** True **HEIC/HEIF**, **AVIF**, **JPEG XL (JXL)**, **TIFF**, **MozJPEG**, and **OxiPNG** conversion & lossless/lossy optimization.
- **AI Cutout, Upscale & Restore (`@imgly/background-removal`, `Transformers.js` / WebGPU):** One-click portrait/product background removal, super-resolution upscaling, object erase/inpainting & auto-colorization.
- **SVG & Vector Lab (`svgo`, `paper.js`):** Full AST SVG optimization, path boolean ops, vector tracing (`imagetracerjs` / `potrace`).

### 3. PDF & Office Document Studios
- **Pro PDF Engine (`mupdf.js` / `qpdf.wasm` + `pdfjs-dist` v4+ + `pdf-lib`):** True **AES-256** encryption & authorized decryption, PDF linearization, font subsetting, true structural compression, form builder (AcroForms), redaction verification, and PDF/A archiving.
- **Multi-Language OCR (`tesseract.js` v5):** Turn scanned PDFs & photos into searchable, selectable PDFs and editable text/Markdown with 100+ language packs.
- **Real Office Suite (`SheetJS` / `ExcelJS`, `mammoth.js`, `docx`, `pptxgenjs`, `TipTap` / `ProseMirror`):** Native **`.xlsx`** multi-sheet read/write with formulas & styling, rich **Google-Docs-style** Word editor with tracked changes/comments, and **`.pptx`** presentation builder.
- **Universal Format Conversion (Optional Server Worker: LibreOffice + Pandoc):** DOCX/XLSX/PPTX ↔ PDF, EPUB ↔ PDF/MOBI, LaTeX → PDF (full TeX Live), Markdown/HTML → publication PDF.

### 4. Data, Spreadsheets & Geospatial Analytics
- **In-Browser SQL Analytics (`DuckDB-WASM` + `Apache Arrow` + `Parquet-WASM`):** Load **hundreds of MBs** of CSV, JSON, NDJSON, Excel, or **Parquet** and run full DuckDB SQL queries, window functions, CTEs & multi-table joins locally at native speed.
- **Pro Spreadsheet Grid (`AG Grid` / `Handsontable` + `HyperFormula`):** Real Excel formulas (`VLOOKUP`, `XLOOKUP`, `SUMIFS`, `INDEX/MATCH`), freeze panes, conditional formatting, cell validation & pivot drag-drop.
- **Interactive Charts & Maps (`ECharts`, `Vega-Lite`, `D3`, `MapLibre GL` / `Leaflet`):** Dashboards with zoom/pan/export, Sankey/Treemap/Heatmap/Candlestick charts, and real interactive **GeoJSON / TopoJSON / Shapefile / KML** map tiles & routing preview.

### 5. Developer, API & HTML Studios
- **Real Code Editor Everywhere (`Monaco Editor` + `Prettier`):** Upgrade HTML File Editor, JSON/YAML/XML/SQL studios, Dev Workbench & API Tester with VS Code syntax highlighting, IntelliSense, Emmet, minimap, multi-cursor editing, and inline diff editor.
- **HTML Page Builder & Editor Pro (`GrapesJS` concepts + `esbuild-wasm` + `LightningCSS` + Tailwind Compiler):** Live **Tailwind CSS** class compiler, **JSX / React / Vue / Next.js / Astro** component export, CSS animations & responsive breakpoint editor, **HTML → PDF / PNG screenshot**, reusable component marketplace & multi-page site ZIP export.
- **Modern Bundling & Minification (`esbuild-wasm`, `SWC`, `Terser`, `LightningCSS`):** True AST-level JS/TS/CSS/HTML bundling, minifying, and TypeScript transpilation in-browser.
- **API & Protocol Client Pro (Optional CORS Proxy):** Full REST, SOAP, **GraphQL** schema explorer, **WebSocket**, **SSE**, **gRPC-Web**, OAuth2 flow helper, environment secrets vault & automated collection runner.
- **Databases & Diagrams (`sql.js` SQLite WASM, `Mermaid.js` full, `AJV`):** Real SQLite DB browser/editor, full Mermaid diagram suite (Gantt, ER, Mindmap, C4, Class, Sequence), and strict JSON Schema Draft 2020-12 validator.

### 6. Design, 3D & Creative Utilities
- **3D Model Studio (`Three.js`):** View, inspect, measure & convert **GLB / GLTF / OBJ / STL / FBX** models with lighting/HDRI presets & snapshot export.
- **Advanced Diagramming (`Rough.js` / `Excalidraw` concepts + `elkjs`):** Auto-layout architecture diagrams, hand-drawn sketch mode, real-time collaboration option.
- **Typography & Color Science (`opentype.js`, `harfbuzzjs`, `Culori`):** Variable font inspector, glyph/font subsetting (WOFF2), OKLCH/Display-P3 wide-gamut palettes & APCA contrast auditing.
- **Live Camera Scanning (`@zxing/wasm` / `html5-qrcode`):** Real-time webcam/mobile QR & barcode scanner alongside high-DPI batch generators.

### 7. Security, Crypto & Archives
- **Modern Cryptography (`libsodium.js`, `OpenPGP.js`, `@noble/*`):** **Argon2id** key derivation, **XChaCha20-Poly1305**, **Ed25519 / X25519**, full **PGP** key management & message/file encryption/signing, **Zxcvbn** password entropy analysis & certificate/X.509 decoder.
- **Universal Archive Manager (`libarchive.wasm`):** Open, browse, and extract **`.7z`**, **`.rar`**, **`.tar.gz`**, **`.tar.bz2`**, **`.tar.xz`**, **`.iso`**, and password-protected ZIPs.

### 8. Business, Finance & Productivity
- **India GST & Global Billing Pro (`ExcelJS`, invoice OCR, optional cloud DB):** Multi-currency invoicing, automated HSN/SAC lookup, e-Invoice JSON schema validation, **OCR receipt/bill auto-entry**, Razorpay/Stripe/UPI payment link generator, client portal links, and recurring billing tracker.
- **Cloud Backup & Team Workspaces (Opt-in Auth + DB):** Sync favorites, drafts, templates, snippets, CRM clients, and Brand Kits across devices with end-to-end encryption option.

### 9. Optional AI Assistants (WebGPU Local or BYO API Key)
- Natural-language → **SQL / Regex / Cron / HTML / CSS / JSON Schema** generator.
- Smart **Document & Receipt OCR extraction** (`Invoice #`, GSTIN, line items → Invoice/CSV).
- **Audio/Video transcription & meeting summary**.
- **Image upscaling, background cutout & object erase**.
- **Code explainer, refactorer & API test assertion generator**.

---

## Migration & Upgrade Roadmap

| Phase | Milestone | Status & Deliverables |
| --- | --- | --- |
| **Phase 0** | Baseline Migration | ✅ `iSmartUtilityKit v4.1` (`160` tools, Full-Screen Pro UX, HTML Builder & Editor) |
| **Phase 1** | Foundation & Platform | ✅ Vite 8 + TypeScript 7, lazy route splitting, IndexedDB autosave, `Prettier` v3 standalone |
| **Phase 2** | Heavy Codecs & Formats | ✅ `ffmpeg.wasm`, `libheif-js`, `@jsquash/*`, `flashraw`, `exceljs`, `sql.js`, `qpdf-wasm`, `tesseract.js` v7, `@breezystack/lamejs` |
| **Phase 3** | Pro Studio Rebuilds | ✅ **8/8 v5 Studios** (`photo`, `pdf`, `data`, `dev`, `audio`, `video`, `design`/`culori`, `security`/`@noble`) |
| **Phase 4** | AI & Cloud (Opt-in) | ✅ WebGPU/WASM `Transformers.js` (`q8` cutout/SAM/depth/upscale/Whisper), `MediaPipe`, BYO-key OpenAI/Gemini/Custom |
| **Phase 5** | Polish & Packaging | ✅ Installable PWA (`manifest.webmanifest`, `icon.svg`, selective offline `sw.js`), v5.0 homepage & FAQs, `npm run test:smoke` (8 engine suites), GitHub Actions CI |

---

## Running & Verifying iSmartUtilityKit Pro v5.0

```bash
npm install
npm run dev          # local Vite dev server
npm run build        # tsc --noEmit && vite build (dist/)
npm run test:smoke   # verifies all 8 studios, chunks, PWA files & WASM/crypto round-trips
npm start            # serve dist/ via zero-dep Node server (server.js)
```

### Deployment Configs Included
- **Firebase Hosting:** [`firebase.json`](firebase.json) (`application/wasm`, `application/manifest+json`, `sw.js` `no-cache`) — run `npm run deploy:firebase` after setting your Firebase project ID.
- **Cloud Run / Node:** [`server.js`](server.js) + [`.gcloudignore`](.gcloudignore) (serves `dist/` with gzip streaming and `application/wasm`).
- **GitHub Actions CI:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs typecheck, build, and smoke suite on `dev`, `qa`, and `main`.

---

## License & Relationship to Classic

- **Classic (strict offline, zero-CDN):** [`Rakesh443/ismartutilitykit`](https://github.com/Rakesh443/ismartutilitykit) (`dev` / `qa` / `prod` branches)
- **Pro (next-gen unconstrained platform):** this repository (`Rakesh443/ismartutilitykit-pro`)
