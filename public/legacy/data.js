/* iSmartUtilityKit v4.0 — Catalog, 12 categories, 160 working offline tools incl. 8 All-in-One Pro Workbenches, HTML Page Builder & HTML File Editor */
window.PK_DATA = (() => {
  'use strict';

  const CATS = [
    { id: 'images', name: 'Images', color: 'var(--blue)', desc: 'Photo Studio Pro (Photoshop-style), compress, mockup, stitch, split & deskew', icon: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>' },
    { id: 'pdf', name: 'PDF', color: 'var(--coral)', desc: 'Master Workbench, Editor Studio, compare, N-up, protect, unlock & tables', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/>' },
    { id: 'data', name: 'Data', color: 'var(--acid)', desc: 'Data Studio Pro (Excel-style), JSON/CSV/XML/YAML, pivot, join & GeoJSON', icon: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>' },
    { id: 'developer', name: 'Developer', color: 'var(--lavender)', desc: 'Dev Workbench Pro, REST/SOAP API, Regex, minify, JWT, Cron & diffs', icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
    { id: 'text', name: 'Text', color: 'var(--yellow)', desc: 'Word (.docx), Notespad, EPUB Reader, Markdown, Case/Line & Mind Map', icon: '<path d="M4 7V4h16v3"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>' },
    { id: 'design', name: 'Design', color: 'var(--pink)', desc: 'HTML Page Builder (44 blocks, 12 templates), HTML File Editor, Design Pro, Whiteboard & Visio', icon: '<circle cx="13.5" cy="6.5" r="0.8"/><circle cx="17.5" cy="10.5" r="0.8"/><circle cx="8.5" cy="7.5" r="0.8"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c1.1 0 2-.9 2-2v-1c0-.5.2-1 .6-1.4s.9-.6 1.4-.6h2c2.2 0 4-1.8 4-4 0-5.5-4.5-10-10-10z"/>' },
    { id: 'files', name: 'Files', color: 'var(--mint)', desc: 'ZIP creator, bulk renamer, hex viewer, batch images & duplicate finder', icon: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>' },
    { id: 'utilities', name: 'Utilities', color: 'var(--orange)', desc: 'QR, barcodes, units, age/date diff, timezones, Pomodoro, SIP & calc', icon: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>' },
    { id: 'business', name: 'Business', color: 'var(--tan)', desc: 'Invoices, quotes, POs, payslips, GST, EMI, ROI/ROAS/CTR & CRM', icon: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>' },
    { id: 'social', name: 'Social', color: 'var(--rose)', desc: 'Post graphics, thread splitter, hashtags, OG preview, PFP & counters', icon: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/>' },
    { id: 'security', name: 'Security', color: 'var(--cyan)', desc: 'Security Vault Pro, AES-256, RSA/ECDSA keys, checksums, TOTP & redact', icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
    { id: 'media', name: 'Media', color: 'var(--magenta)', desc: 'Audio Studio Pro (DAW), Video & GIF Studio Pro, Recorder & frames', icon: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>' }
  ];

  const TOOLS = [
    // Images (18)
    { id: 'photo-studio-pro', name: 'Photo & Image Studio Pro ★', cat: 'images', desc: 'All-in-one Photoshop-style editor: multi-layers, 16 blend modes, 5-point Tone Curves, live RGB histogram, Brush/Eraser/Wand/Bucket/Shapes/Text/Blur, Crop, Mockup, BG remove, Watermark & export PNG/JPG/WebP/ICO/PDF/ZIP.', accepts: ['image'], featured: true },
    { id: 'image-compressor', name: 'Image Compressor & Converter', cat: 'images', desc: 'Convert PNG/JPG/WebP/AVIF, tune quality 1–100, cap max size, and compare byte savings.', accepts: ['image'], featured: true },
    { id: 'photo-editor', name: 'Photo Editor', cat: 'images', desc: 'Editorial presets, Before/After split slider, Undo/Redo, brightness, contrast, blur, rotate & flip.', accepts: ['image'], featured: true },
    { id: 'device-mockup', name: 'Device & Browser Mockup', cat: 'images', desc: 'Wrap screenshots in macOS/Windows browser, Laptop, Phone, or Tablet frames over custom gradients.', accepts: ['image'], featured: true },
    { id: 'screenshot-stitch', name: 'Stitch Screenshots', cat: 'images', desc: 'Combine multiple screenshots vertically or side-by-side with gap, reorder & background controls.', accepts: ['image'] },
    { id: 'image-splitter', name: 'Split Image into Grid / Tiles', cat: 'images', desc: 'Cut images in half or into N×M grid tiles (e.g. IG 3×3) and download all as a ZIP.', accepts: ['image'] },
    { id: 'document-deskew', name: 'Document Deskew & Scan Boost', cat: 'images', desc: 'Auto-detect tilted scan angle or manually straighten with alignment grid & B&W contrast boost.', accepts: ['image'] },
    { id: 'white-bg-remover', name: 'White Background Remover', cat: 'images', desc: 'Quick luminance threshold + edge flood-fill mode to turn white backgrounds transparent PNG.', accepts: ['image'] },
    { id: 'photo-filters', name: 'Photo Filters & Privacy Redact', cat: 'images', desc: 'Duotone, Pixel Art, Pencil Sketch, Vignette, Sepia, B&W + drag pixelated privacy blur boxes.', accepts: ['image'] },
    { id: 'screenshot-studio', name: 'Screenshot Studio', cat: 'images', desc: 'Frame screenshots with gradients, window chrome, shadows, rounded corners & caption annotations.', accepts: ['image'], featured: true },
    { id: 'image-watermark', name: 'Image Watermark & Stamp', cat: 'images', desc: 'Single or tiled diagonal text/logo watermark with opacity, angle, placement & batch ZIP export.', accepts: ['image'], featured: true },
    { id: 'image-collage', name: 'Image Collage & Grid Maker', cat: 'images', desc: 'Combine 2–9 photos into clean grid layouts with spacing, radius, backgrounds & captions.', accepts: ['image'] },
    { id: 'palette-extractor', name: 'Image Color Palette Extractor', cat: 'images', desc: 'Extract dominant HEX/RGB/OKLCH colors from any photo and export CSS, Tailwind, or JSON.', accepts: ['image'] },
    { id: 'image-resizer', name: 'Image Resizer', cat: 'images', desc: 'Resize images to exact pixels or percentage with aspect-ratio lock.', accepts: ['image'] },
    { id: 'image-cropper', name: 'Image Cropper', cat: 'images', desc: 'Interactive drag-to-crop box with Free/1:1/4:3/16:9/9:16 ratios, rotate & export.', accepts: ['image'] },
    { id: 'bg-remover', name: 'Solid Background Remover', cat: 'images', desc: 'Click any solid color to key it out with tolerance & feathering to transparent PNG.', accepts: ['image'] },
    { id: 'exif-inspector', name: 'EXIF Inspector & Stripper', cat: 'images', desc: 'Read JPEG EXIF/GPS & PNG metadata locally, then strip metadata bytes losslessly.', accepts: ['image'] },
    { id: 'svg-to-png', name: 'SVG to PNG', cat: 'images', desc: 'Safely rasterize SVG markup (scripts stripped) at 1×, 2×, or 4× scale.', accepts: ['svg'] },

    // PDF (23)
    { id: 'pdf-workbench', name: 'PDF Master Workbench ★', cat: 'pdf', desc: 'Load ONE PDF once and chain Stamp, Watermark, Rotate/Reverse/Range Extract, Metadata/Link Scrub, Text/PNG ZIP Export, plus 1-click Editor & Protect handoffs.', accepts: ['pdf'], featured: true },
    { id: 'pdf-editor', name: 'PDF Studio & Editor Pro ★', cat: 'pdf', desc: 'Desktop-class v5 workbench: QPDF WASM ISO AES-256 lock/unlock, Fast Web View linearization & repair, interactive AcroForm builder, Tesseract v7 OCR searchable PDF, irreversible 2× DPI redact, signatures, Bates numbering, merge/reorder & ZIP/MD export.', accepts: ['pdf'], featured: true },
    { id: 'pdf-compare', name: 'Compare PDFs (Visual Diff)', cat: 'pdf', desc: 'Pixel-diff overlay, side-by-side & blend slider comparing two PDFs locally with % changed readout.', accepts: ['pdf'], featured: true },
    { id: 'pdf-nup', name: 'Booklet & N-up Imposition', cat: 'pdf', desc: 'Arrange PDFs into 2-up, 4-up grids or saddle-stitch duplex booklet sheets with fold guides.', accepts: ['pdf'] },
    { id: 'pdf-interleave', name: 'Merge Front & Back Scans', cat: 'pdf', desc: 'Interleave odd and even scanned PDFs (reverse ADF back stack option) into one ordered PDF.', accepts: ['pdf'] },
    { id: 'pdf-metadata-bookmarks', name: 'PDF Metadata, Bookmarks & Attachments', cat: 'pdf', desc: 'Edit Title/Author/Subject/Keywords, write /Outlines bookmarks & embed file attachments locally.', accepts: ['pdf'] },
    { id: 'pdf-link-auditor', name: 'PDF Link Auditor', cat: 'pdf', desc: 'Extract & safety-check clickable /URI link annotations, export CSV, or strip all links.', accepts: ['pdf'] },
    { id: 'pdf-resize', name: 'PDF Page Resize / Standardize', cat: 'pdf', desc: 'Resize pages to A4, Letter, Legal, A3, A5 or Custom mm with Fit/Fill/Stretch & margins.', accepts: ['pdf'] },
    { id: 'pdf-table-extract', name: 'PDF Table Extractor → CSV', cat: 'pdf', desc: 'Cluster digital PDF text coordinates into rows & columns and export clean CSV or JSON.', accepts: ['pdf'] },
    { id: 'doc-to-pdf', name: 'HTML / Markdown / CSV / Text → PDF', cat: 'pdf', desc: 'Convert Markdown, CSV tables, stripped HTML, or plain text into paginated vector PDFs.', accepts: ['text'] },
    { id: 'signature-extractor', name: 'Signature Extractor', cat: 'pdf', desc: 'Turn a photo of handwritten ink on paper into a clean, trimmed, re-tinted transparent PNG.', accepts: ['image'] },
    { id: 'pdf-protect', name: 'Protect PDF (Password)', cat: 'pdf', desc: 'Encrypt PDFs offline with real ISO 32000-1 RC4-128 User/Owner passwords & print/copy permissions.', accepts: ['pdf'], featured: true },
    { id: 'pdf-unlock', name: 'Unlock PDF (Remove Password)', cat: 'pdf', desc: 'Remove PDF passwords using the authorized password — lossless RC4 decrypt or pdf.js AES fallback.', accepts: ['pdf'], featured: true },
    { id: 'pdf-merge', name: 'Merge PDF', cat: 'pdf', desc: 'Combine PDFs with drag-and-drop thumbnail reorder and per-file page ranges.', accepts: ['pdf'], featured: true },
    { id: 'pdf-split', name: 'Split & Extract PDF', cat: 'pdf', desc: 'Visual thumbnail page picker, extract custom ranges, or burst every page into a ZIP.', accepts: ['pdf'], featured: true },
    { id: 'pdf-compress', name: 'Compress PDF', cat: 'pdf', desc: 'Reduce PDF size via real JPEG page optimization or lossless object-stream rewrite.', accepts: ['pdf'], featured: true },
    { id: 'pdf-page-numbers', name: 'PDF Page Numbers & Header', cat: 'pdf', desc: 'Add Page X of Y, Bates numbering, custom headers/footers, dates & margins via pdf-lib.', accepts: ['pdf'] },
    { id: 'pdf-form-filler', name: 'PDF Form Filler & Overlay', cat: 'pdf', desc: 'Fill existing AcroForm fields or stamp text/checkbox/date overlays and flatten PDF.', accepts: ['pdf'] },
    { id: 'pdf-to-jpg', name: 'PDF to JPG / PNG', cat: 'pdf', desc: 'Rasterize PDF pages locally with pdf.js at 1×–3× scale and download or ZIP all.', accepts: ['pdf'] },
    { id: 'images-to-pdf', name: 'Images to PDF', cat: 'pdf', desc: 'Pack PNG/JPG/WebP images into A4, Letter, or Fit PDF with margins and reordering.', accepts: ['image'] },
    { id: 'pdf-to-text', name: 'PDF Viewer & Text Extractor', cat: 'pdf', desc: 'Zoomable local PDF reader with search highlight plus full per-page text/MD extraction.', accepts: ['pdf'] },
    { id: 'pdf-watermark', name: 'PDF Watermark & Rotate', cat: 'pdf', desc: 'Stamp diagonal text watermarks, rotate pages, and edit PDF metadata.', accepts: ['pdf'] },
    { id: 'pdf-sign', name: 'Quick Sign PDF', cat: 'pdf', desc: 'Draw a signature on canvas and stamp it onto a blank or uploaded PDF.', accepts: ['pdf'] },

    // Data (14)
    { id: 'data-studio-pro', name: 'Data & Spreadsheet Studio Pro ★', cat: 'data', desc: 'Desktop-class v5 workbench: multi-sheet formula grid (=SUM/IF/ROUND), real SQLite WASM SQL Lab (sql.js CTEs/window/JOINs), ExcelJS styled .xlsx & .sqlite I/O, Pivot + heatmap, 7 SVG/2×PNG charts, IQR outlier profiling, PII mask/join & 13-format export.', accepts: ['csv'], featured: true },
    { id: 'json-formatter', name: 'JSON Studio & Formatter', cat: 'data', desc: 'Beautify, minify, sort keys, validate, and view Raw / Tree / Table / YAML / CSV.', accepts: ['json'], featured: true },
    { id: 'csv-pivot', name: 'CSV Pivot Table', cat: 'data', desc: 'Group CSV data into pivot matrices (Sum/Count/Avg/Min/Max) with heatmap shading & CSV export.', accepts: ['csv'], featured: true },
    { id: 'csv-join', name: 'CSV Table Join / Lookup', cat: 'data', desc: 'Inner, Left, Right & Full Outer join two CSV tables on matching key columns offline.', accepts: ['csv'] },
    { id: 'table-transposer', name: 'Table Transposer', cat: 'data', desc: 'Flip rows and columns cleanly between CSV, TSV & Markdown table formats.', accepts: ['csv'] },
    { id: 'column-anonymizer', name: 'Column Anonymizer / Masker', cat: 'data', desc: 'Mask, redact, deterministically hash, fake-name, or drop sensitive CSV columns locally.', accepts: ['csv'] },
    { id: 'descriptive-stats', name: 'Descriptive Statistics', cat: 'data', desc: 'Mean, median, mode, variance, std dev, quartiles, skewness, outliers + SVG box-plot & histogram.', accepts: [] },
    { id: 'random-sample', name: 'Random Sample Picker', cat: 'data', desc: 'CSPRNG or seeded sampling (with/without replacement) and shuffle for lists or datasets.', accepts: [] },
    { id: 'geojson-preview', name: 'GeoJSON Map Preview', cat: 'data', desc: 'Preview Point, LineString, Polygon & MultiPolygon GeoJSON as clean offline vector SVG.', accepts: ['json'] },
    { id: 'json-path', name: 'JSON Path & Query Tester', cat: 'data', desc: 'Filter JSON with dot, bracket, [*] and recursive .. expressions with table preview.', accepts: ['json'] },
    { id: 'xml-json', name: 'XML ⇄ JSON & Formatter', cat: 'data', desc: 'Validate, pretty-print, minify, and convert between XML and JSON offline.', accepts: ['text'] },
    { id: 'csv-studio', name: 'CSV Studio', cat: 'data', desc: 'Auto-detect delimiter, sort, dedupe, Bar/Line/Histogram/Pie charts & JSON/TSV export.', accepts: ['csv'], featured: true },
    { id: 'csv-analyzer', name: 'CSV Analyzer & Splitter', cat: 'data', desc: 'Profile column types, missing cells, stats, IQR outliers, and split columns by delimiter.', accepts: ['csv'] },
    { id: 'mock-data', name: 'Mock Data Generator', cat: 'data', desc: 'Generate realistic test datasets (5–200 rows) as JSON or CSV.', accepts: [] },

    // Developer (22)
    { id: 'dev-studio-pro', name: 'Developer Workbench Pro ★', cat: 'developer', desc: 'Desktop-class v5 IDE: Prettier v3 AST formatter (JS/TS/JSON/HTML/CSS/SCSS/YAML/MD/SQL), JSON→TS/Go/SQL codegen, diff v10 semantic/unified patch, AJV 8 JSON Schema validator, 20-op pipeline, Regex Lab, JWT sign/verify, SHA/HMAC, UUIDv7/ULID/NanoID & Cron.', accepts: ['text'], featured: true },
    { id: 'api-tester', name: 'HTTP / REST / SOAP Client', cat: 'developer', desc: 'Postman & SoapUI style request tester: Collections, Envs, SOAP 1.1/1.2 + WSDL parser, Tests, Code gen & Mock Echo.', accepts: ['text'], featured: true },
    { id: 'code-minifier', name: 'HTML / CSS / JS Minifier & Beautifier', cat: 'developer', desc: 'Safe comment/whitespace minifier preserving JS strings plus pretty-printer & byte savings.', accepts: ['text'] },
    { id: 'httpie-generator', name: 'HTTPie Code Generator', cat: 'developer', desc: 'Build clean HTTPie CLI commands (plus matching cURL) from method, URL, headers & JSON body.', accepts: ['text'] },
    { id: 'semver-tester', name: 'Semver Parser & Range Tester', cat: 'developer', desc: 'Parse versions, test ^ ~ >= <= || ranges, and bump patch/minor/major/prerelease.', accepts: [] },
    { id: 'base-converter', name: 'Text ↔ Binary / Hex / Octal / ASCII', cat: 'developer', desc: 'UTF-8 live bidirectional converter across Text, Hex, Binary, Octal & Decimal byte arrays.', accepts: ['text'] },
    { id: 'utm-cleaner', name: 'UTM & Tracking Param Remover', cat: 'developer', desc: 'Bulk strip utm_*, fbclid, gclid, msclkid, _ga & custom query trackers from URLs.', accepts: ['text'] },
    { id: 'json-diff', name: 'JSON Structural & Webhook Diff', cat: 'developer', desc: 'Deep semantic JSON diff ignoring key order — inspect Added/Removed/Changed paths & export patch.', accepts: ['json'], featured: true },
    { id: 'regex-tester', name: 'Regex Tester', cat: 'developer', desc: 'Live match highlighting, 6 flag toggles, capture groups, replace & pattern library.', accepts: ['text'], featured: true },
    { id: 'diff-checker', name: 'Diff Checker', cat: 'developer', desc: 'Side-by-side or unified text & semantic JSON diffs with patch export.', accepts: ['text'], featured: true },
    { id: 'mermaid-diagram', name: 'Code to Flowchart & Sequence', cat: 'developer', desc: 'Write flowchart or sequence syntax offline and export crisp SVG/PNG diagrams.', accepts: ['text'], featured: true },
    { id: 'json-schema-gen', name: 'JSON → TS, Zod, Schema & Go', cat: 'developer', desc: 'Convert JSON into TypeScript interfaces, Zod validators, JSON Schema, Go & Python models.', accepts: ['json'] },
    { id: 'network-cidr', name: 'IP Subnet & CIDR Calculator', cat: 'developer', desc: 'IPv4 CIDR network, broadcast, usable host range, wildcard & binary subnet mask.', accepts: [] },
    { id: 'sql-formatter', name: 'SQL Formatter & Minifier', cat: 'developer', desc: 'Format, minify, and highlight SQL queries across standard dialects with safe literal handling.', accepts: ['text'] },
    { id: 'yaml-json', name: 'YAML ⇄ JSON Converter', cat: 'developer', desc: 'Format and validate YAML, convert YAML to JSON or JSON back to clean YAML offline.', accepts: ['text'] },
    { id: 'cron-builder', name: 'Cron Expression Builder', cat: 'developer', desc: 'Visual schedule builder, plain-English meaning & next 10 run timestamps with timezone.', accepts: [] },
    { id: 'http-curl', name: 'HTTP Status & cURL Converter', cat: 'developer', desc: 'Searchable HTTP status/MIME reference + offline cURL to fetch, axios & Python requests.', accepts: ['text'] },
    { id: 'md-table-builder', name: 'Markdown Table & Grid Builder', cat: 'developer', desc: 'Spreadsheet grid editor with CSV/TSV paste exporting Markdown, HTML, CSV & LaTeX.', accepts: ['csv'] },
    { id: 'css-layout-studio', name: 'CSS Flexbox & Grid Playground', cat: 'developer', desc: 'Interactive Flexbox/Grid tracks, gaps & alignment playground with copyable HTML/CSS.', accepts: [] },
    { id: 'id-generator', name: 'UUID, ULID & Nano ID', cat: 'developer', desc: 'Generate batches of UUID v4, time-ordered UUID v7, ULID & custom Nano IDs via CSPRNG.', accepts: [] },
    { id: 'jwt-decoder', name: 'JWT Decoder', cat: 'developer', desc: 'Inspect JWT header, payload, and expiry locally — never sent to a server.', accepts: [] },
    { id: 'encoders', name: 'Base64, URL, Hash & HMAC', cat: 'developer', desc: 'UTF-8 Base64, URL encode, HTML escape, SHA-1/256/384/512 & HMAC-SHA256.', accepts: ['text'] },

    // Text (14)
    { id: 'word-processor', name: 'Word / Document Studio', cat: 'text', desc: 'Rich Word-like editor with ribbon, tables, Outline, headers/footers, drafts & real .docx import/export.', accepts: ['text'], featured: true },
    { id: 'notes-pad', name: 'Notespad Studio', cat: 'text', desc: 'Multi-note offline Notepad with tags, pin, Checklist mode, Find/Replace, F5 stamp, Focus & PDF/MD export.', accepts: ['text'], featured: true },
    { id: 'epub-reader', name: 'EPUB Reader (Offline)', cat: 'text', desc: 'Open DRM-free .epub eBooks locally via JSZip with sanitized chapter reader, TOC & font scaling.', accepts: ['any'], featured: true },
    { id: 'word-frequency', name: 'Word Frequency & Keyword Density', cat: 'text', desc: '1/2/3-gram term counts, stopword filter, density %, visual bar chart & CSV export.', accepts: ['text'] },
    { id: 'case-converter', name: 'Case Converter Suite', cat: 'text', desc: 'Live cards for camelCase, PascalCase, snake_case, kebab-case, COBOL, Title, slug & dot.case.', accepts: ['text'] },
    { id: 'line-tools', name: 'Line Tools Studio', cat: 'text', desc: 'Reverse, shuffle, number, trim, dedupe, sort, add prefix/suffix & filter lines matching text.', accepts: ['text'] },
    { id: 'markdown-editor', name: 'Markdown Editor', cat: 'text', desc: 'Edit/Split/Preview GFM Markdown safely with remote images blocked by default.', accepts: ['md'], featured: true },
    { id: 'visual-mindmap', name: 'Visual Mind Map Canvas', cat: 'text', desc: 'Drag-and-drop mind mapping with curved branches, + Child Node, Save/Drafts, Export PNG/SVG/PDF/JSON & Import.', accepts: [], featured: true },
    { id: 'mindmap-studio', name: 'Outline to Mind Map', cat: 'text', desc: 'Turn indented text outlines into colorful vector SVG/PNG mind maps offline.', accepts: ['text'], featured: true },
    { id: 'markdown-slides', name: 'Markdown Slide Deck', cat: 'text', desc: 'Write presentations split by --- with themes, slide navigation & standalone HTML export.', accepts: ['md'] },
    { id: 'readability-checker', name: 'Readability & Tone Checker', cat: 'text', desc: 'Flesch-Kincaid grade, passive voice, long sentences, adverbs/fillers & keyword density.', accepts: ['text'] },
    { id: 'latex-math', name: 'LaTeX Math & Doc Preview', cat: 'text', desc: 'Lightweight offline LaTeX math/document editor with live preview & Print-to-PDF export.', accepts: ['text'] },
    { id: 'text-extractor', name: 'Text Analyzer & Extractor', cat: 'text', desc: 'Reading/speaking time, stats & extract URLs, emails, #hashtags, @mentions & IPs.', accepts: ['text'] },
    { id: 'text-cleaner', name: 'Text Cleaner & Counter', cat: 'text', desc: 'Change case, deduplicate, sort lines, strip blanks, and live word stats.', accepts: ['text'] },

    // Design (15)
    { id: 'html-builder', name: 'HTML Page Builder & Generator ★', cat: 'design', desc: 'Drag-and-drop canvas (Flow or Free X/Y) with 44 components, 12 templates, 8 themes, saved snippets, SEO/OG meta, sandboxed preview & .html / .zip export.', accepts: [], featured: true },
    { id: 'html-editor', name: 'HTML File Editor & Visual Studio ★', cat: 'design', desc: 'Upload any .html/.htm file to edit visually or in Split/Code view: click-to-edit DOM tree, live :root CSS vars, global color swap, 44-block injector, Find/Replace, SEO audit & .html / .zip export.', accepts: ['text'], featured: true },
    { id: 'design-css-pro', name: 'Design & CSS Studio Pro ★', cat: 'design', desc: 'Desktop-class v5 Design System IDE: culori v4 OKLCH/Display-P3/OKLAB, WCAG 2.1 + APCA Lc contrast, 50–950 OKLCH scale, CVD color-blindness simulator, harmonies, Glass/Neu/Brutal/Clay surfaces, cubic-bezier lab, fluid clamp() type, SVG waves/blobs/grids & Tailwind v4 @theme export.', accepts: [], featured: true },
    { id: 'whiteboard-studio', name: 'Whiteboard Studio', cat: 'design', desc: 'Clean freehand whiteboard (Pen, Highlighter, Stickies, Text, Focus Mode) with Save, Drafts, Export & Import.', accepts: [], featured: true },
    { id: 'visio-studio', name: 'Visio & Flowchart Studio', cat: 'design', desc: '19 Visio & cloud architecture stencils, smart elbow connectors, swimlanes, Save/Drafts & full SVG/PDF export.', accepts: [], featured: true },
    { id: 'sticky-board', name: 'Retro & Sticky Board', cat: 'design', desc: 'Miro/FigJam-style pastel sticky notes, stickers, SWOT, Retro, Eisenhower, Empathy & Save/Drafts.', accepts: [], featured: true },
    { id: 'svg-optimizer', name: 'SVG Optimizer & Inspector', cat: 'design', desc: 'Strip metadata/comments/scripts, round coordinates, preview safely & download smaller SVG.', accepts: ['svg'] },
    { id: 'css-surface-gen', name: 'Glass / Neu / Brutalism CSS', cat: 'design', desc: 'Interactive Glassmorphism, Neumorphism & Neo-Brutalism CSS card generator with live preview.', accepts: [] },
    { id: 'font-inspector', name: 'Local Font Inspector', cat: 'design', desc: 'Load local .ttf/.otf/.woff/.woff2 fonts, inspect SFNT name metadata & preview waterfall sizes.', accepts: ['any'] },
    { id: 'color-tools', name: 'Color Picker, CVD & APCA', cat: 'design', desc: 'HEX/RGB/HSL/OKLCH, harmonies, 50–950 scale, WCAG + APCA Lc & color-blindness simulator.', accepts: [], featured: true },
    { id: 'gradient-generator', name: 'Gradient Generator', cat: 'design', desc: 'Multi-stop linear, radial, and conic CSS gradients with presets & PNG export.', accepts: [], featured: true },
    { id: 'svg-studio', name: 'SVG Wave, Blob & Patterns', cat: 'design', desc: 'Generate layered waves, organic blobs & geometric dot/grid/stripe SVG + CSS data-URI.', accepts: [] },
    { id: 'favicon-builder', name: 'Favicon & App Icon Pack', cat: 'design', desc: 'Image/emoji/letter to 16–512px PNGs, real favicon.ico, apple-touch-icon & manifest ZIP.', accepts: ['image'] },
    { id: 'shadow-generator', name: 'Box Shadow Generator', cat: 'design', desc: 'Interactive CSS box-shadow studio with inset, blur, spread, and copyable CSS.', accepts: [] },
    { id: 'css-type-studio', name: 'Radius, Type Scale & Fonts', cat: 'design', desc: '4-corner border-radius CSS, modular typographic scales & offline editorial font pairings.', accepts: [] },

    // Files (6)
    { id: 'zip-tool', name: 'ZIP Creator & Extractor', cat: 'files', desc: 'Create real ZIP archives or open and extract individual files from any .zip.', accepts: ['zip'], featured: true },
    { id: 'bulk-renamer', name: 'Bulk File Renamer → ZIP', cat: 'files', desc: 'Regex find/replace, prefix/suffix, sequence numbering, case rules & export renamed .zip.', accepts: ['any'], featured: true },
    { id: 'hex-viewer', name: 'Standalone Hex Viewer', cat: 'files', desc: 'Windowed 256-byte virtual hex + ASCII dump with jump-to-offset & u8/u16/u32 inspector.', accepts: ['any'] },
    { id: 'batch-images', name: 'Batch Image Processor', cat: 'files', desc: 'Bulk rename, resize, convert, and compress multiple images into one .zip archive.', accepts: ['image'], featured: true },
    { id: 'duplicate-finder', name: 'Duplicate File Finder', cat: 'files', desc: 'Hash multiple local files via SHA-256 to detect exact duplicates & reclaimable bytes.', accepts: ['any'] },
    { id: 'file-inspector', name: 'File Inspector', cat: 'files', desc: 'Check MIME, size, SHA-256 hash, magic bytes hex dump, and jump to a matching tool.', accepts: ['any'] },

    // Utilities (9)
    { id: 'qr-generator', name: 'QR Code & Batch Studio', cat: 'utilities', desc: 'URL, UPI, Wi-Fi, vCard, ICS, WhatsApp, Geo QR with gradients, borders, logo & batch ZIP.', accepts: [], featured: true },
    { id: 'barcode-generator', name: 'Barcode Generator', cat: 'utilities', desc: 'Pure-JS Code 128, EAN-13, UPC-A, Code 39 & ITF-14 barcodes with PNG/SVG export.', accepts: [], featured: true },
    { id: 'age-date-calc', name: 'Age & Date-Diff Calculator', cat: 'utilities', desc: 'Exact years/months/days, business days between dates, weeks & add/subtract day offset.', accepts: [] },
    { id: 'timezone-planner', name: 'Timezone & Meeting Planner', cat: 'utilities', desc: 'Multi-city live clocks, IST/UTC/EST/PST/GMT/JST overlap slider & copyable invite text.', accepts: [] },
    { id: 'pomodoro-timer', name: 'Pomodoro & Multi-Timer', cat: 'utilities', desc: 'Focus/break cycles, Web Audio chime, concurrent countdown board & session log.', accepts: [] },
    { id: 'unit-converter', name: 'Unit Converter', cat: 'utilities', desc: '11 unit categories with swap controls and full live conversion table.', accepts: [] },
    { id: 'calc-timestamp', name: 'Calculator & Timestamp', cat: 'utilities', desc: 'Safe scientific calc (n!, nCr, M+/MR/MC, history) + live Unix epoch ↔ ISO converter.', accepts: [] },
    { id: 'compound-interest', name: 'Compound Interest & SIP', cat: 'utilities', desc: 'Lump-sum & SIP growth planner (INR/USD/EUR) with inflation mode, SVG chart & schedule.', accepts: [] },
    { id: 'aspect-ratio', name: 'Aspect Ratio Calculator', cat: 'utilities', desc: 'Solve dimensions proportionally, reduce ratios via GCD & preview common screen sizes.', accepts: [] },

    // Business (16)
    { id: 'invoice-generator', name: 'Invoice Generator', cat: 'business', desc: 'Branded invoices, custom item fields, client/catalog pick, UPI QR, drafts & multi-page PDF.', accepts: [], featured: true },
    { id: 'quote-generator', name: 'Estimate / Quotation', cat: 'business', desc: 'Branded quotes with validity date, custom columns, UPI QR, PDF & 1-click Convert to Invoice.', accepts: [], featured: true },
    { id: 'receipt-generator', name: 'Receipt Generator', cat: 'business', desc: 'Branded receipts with custom fields, Thermal 80mm mode, UPI QR, drafts & multi-page PDF.', accepts: [], featured: true },
    { id: 'bill-generator', name: 'Simple Bill Generator', cat: 'business', desc: 'Cash memo with custom fields, Thermal 80mm mode, GST, words, UPI QR & multi-page PDF.', accepts: [] },
    { id: 'po-generator', name: 'Purchase Order (PO)', cat: 'business', desc: 'Vendor & ship-to purchase orders with delivery dates, custom columns, drafts & PDF.', accepts: [] },
    { id: 'credit-note-generator', name: 'Credit & Debit Note', cat: 'business', desc: 'Adjust original invoices with return/adjustment reasons, tax reversal & multi-page PDF.', accepts: [] },
    { id: 'expense-packing', name: 'Expense Report & Packing Slip', cat: 'business', desc: 'Branded expense reports & price-free packing slips with custom fields, drafts & PDF.', accepts: [] },
    { id: 'marketing-roi-calc', name: 'ROI, ROAS, CTR, CPM & Commission', cat: 'business', desc: 'Calculate marketing ROI, ROAS, CTR, CPM, CPC, CPA, sales commission & CAGR instantly.', accepts: [] },
    { id: 'org-chart-studio', name: 'Org Chart Builder', cat: 'business', desc: 'Visual reporting hierarchies with role cards, + Add Report, Save/Drafts & PNG/SVG/PDF/JSON export.', accepts: [], featured: true },
    { id: 'kanban-board', name: 'Kanban & Task Board', cat: 'business', desc: 'Drag-and-drop project board (Backlog/To Do/In Progress/Done) saved locally + JSON export.', accepts: [], featured: true },
    { id: 'gantt-timeline', name: 'Gantt Timeline Planner', cat: 'business', desc: 'Project schedule with % progress bars, live SVG Gantt chart, CSV & SVG export.', accepts: [] },
    { id: 'resume-builder', name: 'ATS Resume / CV Builder', cat: 'business', desc: 'Clean Classic/Modern/Compact resume templates with live preview, Print & A4 PDF export.', accepts: [], featured: true },
    { id: 'gst-calculator', name: 'GST / VAT & Tax Calculator', cat: 'business', desc: 'India CGST/SGST vs IGST split + global inclusive/exclusive reverse-tax calculator.', accepts: [] },
    { id: 'payslip-generator', name: 'Salary / CTC & Payslip', cat: 'business', desc: 'Branded monthly payslip PDF (PF/PT/TDS, net in words) + annual CTC breakdown.', accepts: [] },
    { id: 'emi-calculator', name: 'EMI & Loan Calculator', cat: 'business', desc: 'Flat vs reducing EMI, prepayment simulator, SVG chart & amortization CSV export.', accepts: [] },
    { id: 'margin-calculator', name: 'Margin, Markup & Break-Even', cat: 'business', desc: 'Profit margin, markup pricing & break-even unit/revenue calculators with live SVG chart.', accepts: [] },

    // Social (7)
    { id: 'social-image-maker', name: 'Social Image Maker', cat: 'social', desc: '14 platform sizes, gradient/pattern backgrounds, photo overlay & PNG/JPG export.', accepts: ['image'], featured: true },
    { id: 'thread-splitter', name: 'Thread Splitter', cat: 'social', desc: 'Split long posts into X (280), Bluesky (300) or Threads (500) chunks with 1/N numbering.', accepts: ['text'] },
    { id: 'hashtag-formatter', name: 'Hashtag Formatter & Builder', cat: 'social', desc: 'Convert keywords to deduped #PascalCase/#lowercase hashtags with platform limits.', accepts: ['text'] },
    { id: 'og-preview', name: 'OG Meta & Link Preview', cat: 'social', desc: 'Preview cards for X, LinkedIn, WhatsApp & Slack plus copyable HTML meta tags.', accepts: ['image'] },
    { id: 'social-counter', name: 'Social Character Counter', cat: 'social', desc: 'Live limits for X, LinkedIn, Instagram, YouTube, Threads, Bluesky, TikTok, SEO & SMS.', accepts: [] },
    { id: 'caption-formatter', name: 'Caption & Line Break Studio', cat: 'social', desc: 'Instagram/LinkedIn-safe blank line preservation, hashtag grouping & live post preview.', accepts: ['text'] },
    { id: 'pfp-maker', name: 'Profile Picture Maker', cat: 'social', desc: 'Crop, zoom, add gradient ring border & export circle/squircle/square avatar PNGs.', accepts: ['image'] },

    // Security (7)
    { id: 'security-files-pro', name: 'Security & File Lab Pro ★', cat: 'security', desc: 'Desktop-class v5 privacy vault: @noble Argon2id + XChaCha20-Poly1305 & AES-256-GCM (PBKDF2-200k), Ed25519 sign/verify, X25519 ECDH, BLAKE3/SHA3/SHA-2 verifier, password entropy/crack-time, secret/PII redactor, 21+ magic-byte hex dump, Shannon entropy & ZIP archive browser.', accepts: ['any'], featured: true },
    { id: 'aes-encryptor', name: 'AES-256 Text & File Encryptor', cat: 'security', desc: 'Real Web Crypto PBKDF2 + AES-256-GCM encryption/decryption for notes or files offline.', accepts: ['any'], featured: true },
    { id: 'keypair-generator', name: 'Key Pair Generator (RSA / ECDSA)', cat: 'security', desc: 'Native Web Crypto RSA-2048 & ECDSA P-256/P-384 key pairs with SPKI/PKCS#8 PEM export.', accepts: [], featured: true },
    { id: 'file-checksum', name: 'File Hash & Checksum Verifier', cat: 'security', desc: 'Compute MD5, SHA-1, SHA-256 & SHA-512 on local files and verify expected checksums.', accepts: ['any'] },
    { id: 'totp-generator', name: 'TOTP / 2FA Code Generator', cat: 'security', desc: 'Offline RFC 6238 authenticator tester (HMAC-SHA1/256) with ring & otpauth:// parser.', accepts: [] },
    { id: 'password-generator', name: 'Password Generator', cat: 'security', desc: 'CSPRNG passwords, passphrases, random strings, secret keys & entropy meter.', accepts: [], featured: true },
    { id: 'text-redactor', name: 'Text Redactor', cat: 'security', desc: 'Auto-mask emails, phones, IPs, URLs, card-like digits & custom keywords.', accepts: ['text'] },

    // Media (9)
    { id: 'audio-studio-pro', name: 'Audio Studio Pro (DAW) ★', cat: 'media', desc: 'Desktop-class v5 DAW: HiDPI waveform selection edits, Strip Silences, 10-band EQ + Compressor/Delay/Reverb/Noise Gate, live FFT Spectrum, BPM & LUFS-approx meter, opt-in local Whisper WASM transcription (SRT/VTT/TXT), Mic Record, and real MP3 (LAMEjs) + 16/24-bit WAV export.', accepts: ['audio'], featured: true },
    { id: 'media-video-pro', name: 'Video & GIF Studio Pro ★', cat: 'media', desc: 'Desktop-class v5 video suite: timeline trim, live filters/sepia/watermark, PNG/JPG/WebP capture, storyboard contact sheet, batch ZIP frames, GIF89a boomerang, filtered WebM capture, audio WAV extract, copyable FFmpeg CLI recipes & opt-in FFmpeg.wasm transcoder (MP4/WebM/MOV/MKV/GIF/MP3/WAV).', accepts: ['video'], featured: true },
    { id: 'media-recorder', name: 'Screen, Mic & Cam Recorder', cat: 'media', desc: 'Screen, mic, cam & Whiteboard+Audio recorder with Visio object board, Undo/Redo & WebM export.', accepts: [], featured: true },
    { id: 'video-extract-audio', name: 'Extract Audio from Video', cat: 'media', desc: 'Decode local video/audio tracks via Web Audio API and export lossless 16-bit PCM WAV.', accepts: ['video'] },
    { id: 'audio-fx-studio', name: 'Audio FX & Spectrogram Studio', cat: 'media', desc: 'Adjust speed (0.5–2×), gain dB, fade & reverse with live frequency spectrogram & WAV export.', accepts: ['audio'] },
    { id: 'audio-trimmer', name: 'Audio Trimmer & WAV', cat: 'media', desc: 'Live waveform trim, fade in/out, dB gain, mono mix, normalize & 16-bit WAV export.', accepts: ['audio'], featured: true },
    { id: 'audio-inspector', name: 'Audio Inspector', cat: 'media', desc: 'Inspect format, duration, sample rate, WAV/ID3v2 tags, peak/RMS loudness & waveform.', accepts: ['audio'] },
    { id: 'video-frames', name: 'Video Frame Extractor', cat: 'media', desc: 'Scrub local videos, capture PNG/JPG frames, or batch-extract frames into a ZIP archive.', accepts: ['video'], featured: true },
    { id: 'video-to-gif', name: 'Video to GIF Maker', cat: 'media', desc: 'Trim local videos (or demo clip) into optimized animated GIF89a using offline gifenc.', accepts: ['video'], featured: true }
  ];

  const QUICK_IDS = [
    'photo-studio-pro', 'pdf-workbench', 'data-studio-pro', 'dev-studio-pro',
    'design-css-pro', 'security-files-pro', 'audio-studio-pro', 'media-video-pro',
    'pdf-editor', 'api-tester', 'word-processor', 'invoice-generator'
  ];

  const TOP_IDS = [
    'photo-studio-pro', 'pdf-workbench', 'data-studio-pro', 'dev-studio-pro',
    'design-css-pro', 'security-files-pro', 'audio-studio-pro', 'media-video-pro',
    'pdf-editor', 'pdf-compare', 'pdf-protect', 'word-processor',
    'notes-pad', 'epub-reader', 'api-tester', 'whiteboard-studio',
    'visio-studio', 'invoice-generator', 'qr-generator', 'media-recorder'
  ];

  const COMMON_TASKS = [
    { label: 'HTML Page Builder ★', tool: 'html-builder' },
    { label: 'HTML File Editor ★', tool: 'html-editor' },
    { label: 'Photo Studio Pro ★', tool: 'photo-studio-pro' },
    { label: 'Audio Studio Pro (DAW) ★', tool: 'audio-studio-pro' },
    { label: 'Video & GIF Studio Pro ★', tool: 'media-video-pro' },
    { label: 'Data & Sheet Studio Pro ★', tool: 'data-studio-pro' },
    { label: 'Dev Workbench Pro ★', tool: 'dev-studio-pro' },
    { label: 'Design & CSS Pro ★', tool: 'design-css-pro' },
    { label: 'Security Vault Pro ★', tool: 'security-files-pro' },
    { label: 'PDF Master Workbench ★', tool: 'pdf-workbench' },
    { label: 'PDF Editor Studio', tool: 'pdf-editor' },
    { label: 'Compare Two PDFs', tool: 'pdf-compare' }
  ];

  const FAQS = [
    { q: 'What are the 8 new Pro Studio Workbenches in v4.0?', a: 'Instead of jumping between dozens of tiny basic tools, iSmartUtilityKit v4.0 adds 8 full desktop-class All-in-One Studios while keeping all 150 original tools intact: Photo & Image Studio Pro (Photoshop-style layers/blend/curves/histogram/export), Audio Studio Pro (Audacity-style waveform edit/5-band EQ/reverb/echo/spectrogram), Video & GIF Studio Pro (trim/filters/contact sheet/GIF/ZIP/audio), Data & Spreadsheet Studio Pro (editable grid/pivot/5 charts/stats/10-format convert), Developer Workbench Pro (pipeline/regex/JWT+HS256/hash/encode/UUID), Design & CSS Studio Pro (live component stage/WCAG/50–900/Glass/Neu/Brutalism), Security & File Lab Pro (AES-256/ECDSA sign+verify/SHA/passwords/PII/hex), and PDF Master Workbench (one persistent PDF session across tools) — plus the drag-and-drop HTML Page Builder (44 blocks, 12 templates) & HTML File Editor Studio.' },
    { q: 'How do Protect PDF and Unlock PDF work offline?', a: 'Protect PDF uses pure-JS ISO 32000-1 Standard Security (/V 2 /R 3, RC4-128) with separate User & Owner passwords and print/copy/modify/form permissions. Unlock PDF performs lossless structural RC4 decryption (preserving vector text & layout) when given the valid password, and automatically falls back to high-DPI pdf.js render-rebuild for AES-128/256 PDFs. It never cracks or bypasses unknown passwords.' },
    { q: 'Does Word Studio support real Microsoft Word (.docx) files?', a: 'Yes! Word / Document Studio uses the vendored offline JSZip library to both export valid OOXML .docx files and import .docx files locally—plus Print-to-PDF, PDF download, HTML, RTF, Markdown & TXT.' },
    { q: 'Are my files, photos, audio, keys, or documents uploaded anywhere?', a: 'No. All 160 tools run 100% locally in your browser memory and localStorage with zero backend servers and zero runtime CDN dependencies.' }
  ];

  const I18N = {
    en: {
      searchEverything: 'Search everything', home: 'Home', allTools: 'All tools', bizHub: 'Business Hub',
      about: 'About', privacy: 'Privacy', settings: 'Settings', recent: 'Recent', favorites: 'Favorites',
      categories: 'Categories', localBadge: 'Local',
      heroTitle: 'Everything you need.', heroRight: 'Right in your', heroWord: 'browser.',
      heroCopy: 'Images. PDFs. Business & GST. Code. Media. Security. All processed directly inside this tab with zero uploads.',
      quickActions: 'Quick actions', commonTasks: 'Common tasks', recentTools: 'Recent tools', yourFavorites: 'Your favorites',
      cats: { images: 'Images', pdf: 'PDF', data: 'Data', developer: 'Developer', text: 'Text', design: 'Design', files: 'Files', utilities: 'Utilities', business: 'Business', social: 'Social', security: 'Security', media: 'Media' }
    },
    es: {
      searchEverything: 'Buscar todo', home: 'Inicio', allTools: 'Herramientas', bizHub: 'Centro Negocios',
      about: 'Acerca de', privacy: 'Privacidad', settings: 'Ajustes', recent: 'Recientes', favorites: 'Favoritos',
      categories: 'Categorías', localBadge: 'Local',
      heroTitle: 'Todo lo que necesitas.', heroRight: 'Directo en tu', heroWord: 'navegador.',
      heroCopy: 'Imágenes. PDFs. Negocios e impuestos. Código. Medios. Seguridad. Todo se procesa localmente sin subir archivos.',
      quickActions: 'Acciones rápidas', commonTasks: 'Tareas comunes', recentTools: 'Recientes', yourFavorites: 'Tus favoritos',
      cats: { images: 'Imágenes', pdf: 'PDF', data: 'Datos', developer: 'Desarrollo', text: 'Texto', design: 'Diseño', files: 'Archivos', utilities: 'Utilidades', business: 'Negocios', social: 'Social', security: 'Seguridad', media: 'Medios' }
    },
    fr: {
      searchEverything: 'Tout rechercher', home: 'Accueil', allTools: 'Tous les outils', bizHub: 'Espace Pro',
      about: 'À propos', privacy: 'Confidentialité', settings: 'Paramètres', recent: 'Récents', favorites: 'Favoris',
      categories: 'Catégories', localBadge: 'Local',
      heroTitle: 'Tout ce dont vous avez besoin.', heroRight: 'Dans votre', heroWord: 'navigateur.',
      heroCopy: 'Images. PDF. Facturation. Code. Médias. Sécurité. Tout est traité localement dans cet onglet sans envoi.',
      quickActions: 'Actions rapides', commonTasks: 'Tâches courantes', recentTools: 'Outils récents', yourFavorites: 'Vos favoris',
      cats: { images: 'Images', pdf: 'PDF', data: 'Données', developer: 'Développeur', text: 'Texte', design: 'Design', files: 'Fichiers', utilities: 'Utilitaires', business: 'Business', social: 'Social', security: 'Sécurité', media: 'Médias' }
    },
    de: {
      searchEverything: 'Alles suchen', home: 'Start', allTools: 'Alle Tools', bizHub: 'Business-Hub',
      about: 'Über', privacy: 'Datenschutz', settings: 'Einstellungen', recent: 'Zuletzt', favorites: 'Favoriten',
      categories: 'Kategorien', localBadge: 'Lokal',
      heroTitle: 'Alles was du brauchst.', heroRight: 'Direkt im', heroWord: 'Browser.',
      heroCopy: 'Bilder. PDFs. Business & Steuern. Code. Medien. Sicherheit. Alles läuft lokal ohne Uploads in diesem Tab.',
      quickActions: 'Schnellzugriff', commonTasks: 'Häufige Aufgaben', recentTools: 'Zuletzt genutzt', yourFavorites: 'Deine Favoriten',
      cats: { images: 'Bilder', pdf: 'PDF', data: 'Daten', developer: 'Entwickler', text: 'Text', design: 'Design', files: 'Dateien', utilities: 'Werkzeuge', business: 'Business', social: 'Social', security: 'Sicherheit', media: 'Medien' }
    },
    hi: {
      searchEverything: 'कुछ भी खोजें', home: 'होम', allTools: 'सभी टूल', bizHub: 'बिज़नेस हब',
      about: 'परिचय', privacy: 'गोपनीयता', settings: 'सेटिंग्स', recent: 'हालिया', favorites: 'पसंदीदा',
      categories: 'श्रेणियाँ', localBadge: 'लोकल',
      heroTitle: 'जो भी आपको चाहिए।', heroRight: 'सीधे आपके', heroWord: 'ब्राउज़र में।',
      heroCopy: 'इमेज, PDF, GST/बिलिंग, कोड, मीडिया और सुरक्षा—सब कुछ बिना किसी अपलोड के सीधे इसी ब्राउज़र टैब में प्रोसेस होता है।',
      quickActions: 'त्वरित कार्य', commonTasks: 'आम काम', recentTools: 'हालिया टूल', yourFavorites: 'आपके पसंदीदा',
      cats: { images: 'इमेज', pdf: 'PDF', data: 'डेटा', developer: 'डेवलपर', text: 'टेक्स्ट', design: 'डिज़ाइन', files: 'फ़ाइलें', utilities: 'यूटिलिटीज़', business: 'बिज़नेस', social: 'सोशल', security: 'सुरक्षा', media: 'मीडिया' }
    }
  };

  function catById(id) { return CATS.find((c) => c.id === id) || CATS[0]; }
  function toolById(id) { return TOOLS.find((t) => t.id === id) || null; }
  function toolsInCat(catId) { return TOOLS.filter((t) => t.cat === catId); }
  function iconSvg(catId, size = 14) {
    const c = catById(catId);
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg>`;
  }

  return { CATS, TOOLS, QUICK_IDS, TOP_IDS, COMMON_TASKS, FAQS, I18N, catById, toolById, toolsInCat, iconSvg };
})();
