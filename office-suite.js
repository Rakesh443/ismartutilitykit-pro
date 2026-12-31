/* iSmartUtilityKit v3.2 — Notespad Studio (notes-pad) & Word / Document Studio (word-processor) with real OOXML .docx import/export via JSZip */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  const uid = () => 'n' + Math.random().toString(36).slice(2, 9);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const readLS = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
  const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const fmtTime = (ts) => { try { return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch { return ''; } };
  const fmtDate = (ts) => { try { return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const xmlEsc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const winAnsiSafe = (s) => String(s ?? '').replace(/₹/g, 'Rs. ').replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/•/g, '*').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');

  // Strict HTML sanitizer (allowlist tags/attrs, strips scripts/iframes/handlers/unsafe URLs)
  function sanitizeRichHtml(raw) {
    const doc = new DOMParser().parseFromString(String(raw || ''), 'text/html');
    const ALLOWED = new Set(['P', 'BR', 'DIV', 'SPAN', 'H1', 'H2', 'H3', 'H4', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'STRIKE', 'SUB', 'SUP', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'HR', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'A', 'IMG']);
    const cleanNode = (node) => {
      if (node.nodeType === 3) return node.cloneNode(false);
      if (node.nodeType !== 1) return null;
      const tag = node.tagName.toUpperCase();
      if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'NOSCRIPT'].includes(tag)) return null;
      if (!ALLOWED.has(tag)) {
        const frag = document.createDocumentFragment();
        [...node.childNodes].forEach((c) => { const cc = cleanNode(c); if (cc) frag.appendChild(cc); });
        return frag;
      }
      const el = document.createElement(tag.toLowerCase());
      for (const a of [...node.attributes]) {
        const nm = a.name.toLowerCase();
        if (nm.startsWith('on')) continue;
        if (nm === 'style') {
          const safeStyle = a.value.replace(/expression\s*\(|javascript:|url\s*\(/gi, '');
          el.setAttribute('style', safeStyle);
        } else if (tag === 'A' && nm === 'href') {
          if (/^(https?:|mailto:|#)/i.test(a.value.trim())) el.setAttribute('href', a.value.trim());
        } else if (tag === 'IMG' && nm === 'src') {
          if (/^(data:image\/(png|jpeg|jpg|webp|gif);base64,|https?:)/i.test(a.value.trim())) el.setAttribute('src', a.value.trim());
        } else if (['colspan', 'rowspan', 'class', 'title', 'target', 'rel', 'alt'].includes(nm)) {
          el.setAttribute(nm, a.value);
        }
      }
      [...node.childNodes].forEach((c) => { const cc = cleanNode(c); if (cc) el.appendChild(cc); });
      return el;
    };
    const holder = document.createElement('div');
    [...doc.body.childNodes].forEach((c) => { const cc = cleanNode(c); if (cc) holder.appendChild(cc); });
    return holder.innerHTML;
  }

  // Light HTML -> Markdown helper
  function htmlToMarkdown(html) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const walk = (n) => {
      if (n.nodeType === 3) return n.textContent;
      if (n.nodeType !== 1) return '';
      const t = n.tagName.toUpperCase();
      const inner = [...n.childNodes].map(walk).join('');
      if (t === 'H1') return `# ${inner.trim()}\n\n`;
      if (t === 'H2') return `## ${inner.trim()}\n\n`;
      if (t === 'H3') return `### ${inner.trim()}\n\n`;
      if (t === 'P' || t === 'DIV') return `${inner.trim()}\n\n`;
      if (t === 'BR') return '\n';
      if (t === 'HR') return '\n---\n\n';
      if (t === 'STRONG' || t === 'B') return `**${inner}**`;
      if (t === 'EM' || t === 'I') return `*${inner}*`;
      if (t === 'S' || t === 'STRIKE') return `~~${inner}~~`;
      if (t === 'CODE') return `\`${inner}\``;
      if (t === 'PRE') return `\`\`\`\n${inner.trim()}\n\`\`\`\n\n`;
      if (t === 'BLOCKQUOTE') return `> ${inner.trim().replace(/\n/g, '\n> ')}\n\n`;
      if (t === 'LI') return `- ${inner.trim()}\n`;
      if (t === 'UL' || t === 'OL') return `${inner}\n`;
      if (t === 'A') return `[${inner}](${n.getAttribute('href') || ''})`;
      if (t === 'TR') {
        const cells = [...n.children].map((c) => walk(c).trim().replace(/\n+/g, ' '));
        return `| ${cells.join(' | ')} |\n`;
      }
      return inner;
    };
    return [...doc.body.childNodes].map(walk).join('').replace(/\n{3,}/g, '\n\n').trim();
  }

  // Light HTML -> RTF exporter
  function htmlToRtf(html, title = 'Document') {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const rtfEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/[^\x20-\x7E]/g, (c) => `\\u${c.charCodeAt(0)}?`);
    const parts = [];
    const walk = (n) => {
      if (n.nodeType === 3) { parts.push(rtfEsc(n.textContent)); return; }
      if (n.nodeType !== 1) return;
      const t = n.tagName.toUpperCase();
      if (t === 'H1') { parts.push('\\pard\\sa140\\b\\fs40 '); [...n.childNodes].forEach(walk); parts.push('\\b0\\fs24\\par\n'); }
      else if (t === 'H2') { parts.push('\\pard\\sa120\\b\\fs32 '); [...n.childNodes].forEach(walk); parts.push('\\b0\\fs24\\par\n'); }
      else if (t === 'H3') { parts.push('\\pard\\sa100\\b\\fs26 '); [...n.childNodes].forEach(walk); parts.push('\\b0\\fs24\\par\n'); }
      else if (t === 'STRONG' || t === 'B') { parts.push('\\b '); [...n.childNodes].forEach(walk); parts.push('\\b0 '); }
      else if (t === 'EM' || t === 'I') { parts.push('\\i '); [...n.childNodes].forEach(walk); parts.push('\\i0 '); }
      else if (t === 'U') { parts.push('\\ul '); [...n.childNodes].forEach(walk); parts.push('\\ulnone '); }
      else if (t === 'LI') { parts.push('\\pard\\li360\\bullet  '); [...n.childNodes].forEach(walk); parts.push('\\par\n'); }
      else if (t === 'BR') parts.push('\\line ');
      else if (t === 'P' || t === 'DIV' || t === 'BLOCKQUOTE') { parts.push('\\pard\\sa100 '); [...n.childNodes].forEach(walk); parts.push('\\par\n'); }
      else [...n.childNodes].forEach(walk);
    };
    [...doc.body.childNodes].forEach(walk);
    return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Calibri;}}{\\info{\\title ${rtfEsc(title)}}}\\fs24\n${parts.join('')}}`;
  }

  // Real OOXML .docx builder using vendored JSZip
  async function exportHtmlToDocx(html, opts = {}) {
    if (!window.JSZip) throw new Error('JSZip library missing');
    const title = opts.title || 'Document';
    const headerText = opts.header || '';
    const footerText = opts.footer || '';
    const pageSize = opts.pageSize || 'A4'; // A4 | Letter | Legal
    const orient = opts.orient || 'portrait';
    // OOXML twips (1 inch = 1440 twips)
    let pw = 11906, ph = 16838; // A4
    if (pageSize === 'Letter') { pw = 12240; ph = 15840; }
    else if (pageSize === 'Legal') { pw = 12240; ph = 20160; }
    if (orient === 'landscape') { const tmp = pw; pw = ph; ph = tmp; }
    const mar = opts.margins === 'narrow' ? 720 : (opts.margins === 'wide' ? 1800 : 1440);

    const dom = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const bodyXml = [];

    const buildRuns = (node, fmt = {}) => {
      if (node.nodeType === 3) {
        const txt = node.textContent;
        if (!txt) return '';
        const rPr = [];
        if (fmt.b) rPr.push('<w:b/>');
        if (fmt.i) rPr.push('<w:i/>');
        if (fmt.u) rPr.push('<w:u w:val="single"/>');
        if (fmt.s) rPr.push('<w:strike/>');
        if (fmt.code) rPr.push('<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>');
        if (fmt.color) rPr.push(`<w:color w:val="${fmt.color}"/>`);
        if (fmt.sz) rPr.push(`<w:sz w:val="${fmt.sz}"/>`);
        return `<w:r>${rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : ''}<w:t xml:space="preserve">${xmlEsc(txt)}</w:t></w:r>`;
      }
      if (node.nodeType !== 1) return '';
      const t = node.tagName.toUpperCase();
      if (t === 'BR') return '<w:r><w:br/></w:r>';
      const next = { ...fmt };
      if (t === 'B' || t === 'STRONG') next.b = true;
      if (t === 'I' || t === 'EM') next.i = true;
      if (t === 'U') next.u = true;
      if (t === 'S' || t === 'STRIKE') next.s = true;
      if (t === 'CODE') next.code = true;
      const col = node.style?.color;
      if (col) {
        const m = col.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/i);
        if (m) next.color = [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('').toUpperCase();
        else if (/^#[0-9a-f]{6}$/i.test(col)) next.color = col.slice(1).toUpperCase();
      }
      return [...node.childNodes].map((c) => buildRuns(c, next)).join('');
    };

    const alignTag = (el) => {
      const a = (el.style?.textAlign || '').toLowerCase();
      if (a === 'center') return '<w:jc w:val="center"/>';
      if (a === 'right') return '<w:jc w:val="right"/>';
      if (a === 'justify') return '<w:jc w:val="both"/>';
      return '';
    };

    const emitBlock = (node) => {
      if (node.nodeType === 3) {
        const txt = node.textContent.trim();
        if (txt) bodyXml.push(`<w:p><w:r><w:t xml:space="preserve">${xmlEsc(txt)}</w:t></w:r></w:p>`);
        return;
      }
      if (node.nodeType !== 1) return;
      const t = node.tagName.toUpperCase();
      if (node.classList?.contains('wp-page-break')) {
        bodyXml.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
        return;
      }
      if (t === 'HR') {
        bodyXml.push('<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="94A3B8"/></w:pBdr></w:pPr></w:p>');
        return;
      }
      if (t === 'H1' || t === 'H2' || t === 'H3' || t === 'H4') {
        const sz = t === 'H1' ? 40 : t === 'H2' ? 32 : 26;
        const runs = buildRuns(node, { b: true, sz });
        bodyXml.push(`<w:p><w:pPr><w:pStyle w:val="Heading${t === 'H4' ? '3' : t[1]}"/><w:spacing w:before="160" w:after="80"/>${alignTag(node)}</w:pPr>${runs}</w:p>`);
        return;
      }
      if (t === 'UL' || t === 'OL') {
        let idx = 1;
        [...node.children].forEach((li) => {
          if (li.tagName.toUpperCase() !== 'LI') return;
          const prefix = t === 'OL' ? `${idx++}. ` : '• ';
          bodyXml.push(`<w:p><w:pPr><w:ind w:left="480" w:hanging="240"/></w:pPr><w:r><w:t xml:space="preserve">${xmlEsc(prefix)}</w:t></w:r>${buildRuns(li)}</w:p>`);
        });
        return;
      }
      if (t === 'TABLE') {
        const rows = [...node.querySelectorAll('tr')];
        if (!rows.length) return;
        const trXml = rows.map((tr) => {
          const cells = [...tr.children].filter((c) => c.tagName === 'TD' || c.tagName === 'TH');
          return `<w:tr>${cells.map((c) => {
            const isTh = c.tagName === 'TH';
            return `<w:tc><w:tcPr>${isTh ? '<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>' : ''}</w:tcPr><w:p>${buildRuns(c, isTh ? { b: true } : {})}</w:p></w:tc>`;
          }).join('')}</w:tr>`;
        }).join('');
        bodyXml.push(`<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders></w:tblPr>${trXml}</w:tbl>`);
        return;
      }
      if (t === 'BLOCKQUOTE') {
        bodyXml.push(`<w:p><w:pPr><w:ind w:left="520"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="12" w:color="3554F5"/></w:pBdr></w:pPr>${buildRuns(node, { i: true, color: '475569' })}</w:p>`);
        return;
      }
      if (t === 'PRE') {
        const lines = (node.textContent || '').split('\n');
        lines.forEach((ln) => {
          bodyXml.push(`<w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${xmlEsc(ln)}</w:t></w:r></w:p>`);
        });
        return;
      }
      if (t === 'P' || t === 'DIV') {
        const inner = [...node.childNodes];
        if (inner.some((c) => c.nodeType === 1 && ['P', 'DIV', 'H1', 'H2', 'H3', 'TABLE', 'UL', 'OL', 'HR', 'BLOCKQUOTE', 'PRE'].includes(c.tagName.toUpperCase()))) {
          inner.forEach(emitBlock);
        } else {
          bodyXml.push(`<w:p><w:pPr><w:spacing w:after="120"/>${alignTag(node)}</w:pPr>${buildRuns(node)}</w:p>`);
        }
        return;
      }
      bodyXml.push(`<w:p>${buildRuns(node)}</w:p>`);
    };

    if (headerText) {
      bodyXml.push(`<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="CBD5E1"/></w:pBdr></w:pPr><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">${xmlEsc(headerText)}</w:t></w:r></w:p>`);
    }
    [...dom.body.childNodes].forEach(emitBlock);
    if (!bodyXml.length) bodyXml.push('<w:p/>');
    if (footerText) {
      bodyXml.push(`<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="CBD5E1"/></w:pBdr></w:pPr><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">${xmlEsc(footerText)}</w:t></w:r></w:p>`);
    }

    const zip = new window.JSZip();
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`);
    zip.folder('_rels').file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`);
    zip.folder('docProps').file('core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${xmlEsc(title)}</dc:title>
  <dc:creator>iSmartUtilityKit Word Studio</dc:creator>
</cp:coreProperties>`);
    zip.folder('word').folder('_rels').file('document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`);
    zip.folder('word').file('styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="40"/><w:color w:val="0F172A"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="1E293B"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="334155"/></w:rPr></w:style>
</w:styles>`);
    zip.folder('word').file('document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml.join('\n    ')}
    <w:sectPr><w:pgSz w:w="${pw}" w:h="${ph}"${orient === 'landscape' ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${mar}" w:right="${mar}" w:bottom="${mar}" w:left="${mar}"/></w:sectPr>
  </w:body>
</w:document>`);
    return await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }

  // Pure-JS .docx importer via JSZip + DOMParser
  async function importDocxToHtml(arrayBuffer) {
    if (!window.JSZip) throw new Error('JSZip library missing');
    const zip = await window.JSZip.loadAsync(arrayBuffer);
    const xmlFile = zip.file('word/document.xml');
    if (!xmlFile) throw new Error('Invalid .docx file (word/document.xml missing)');
    const xmlStr = await xmlFile.async('string');
    const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
    const local = (el) => el.localName || el.nodeName.split(':').pop() || '';
    const renderRun = (r) => {
      const rPr = [...r.children].find((c) => local(c) === 'rPr');
      let txt = [...r.getElementsByTagName('*')].filter((n) => local(n) === 't').map((n) => n.textContent).join('');
      if ([...r.children].some((c) => local(c) === 'br')) txt += '\n';
      let out = xmlEsc(txt).replace(/\n/g, '<br>');
      if (rPr) {
        const has = (name) => [...rPr.children].some((c) => local(c) === name && c.getAttribute('w:val') !== 'false' && c.getAttribute('w:val') !== '0');
        if (has('b')) out = `<strong>${out}</strong>`;
        if (has('i')) out = `<em>${out}</em>`;
        if (has('u')) out = `<u>${out}</u>`;
        if (has('strike')) out = `<s>${out}</s>`;
      }
      return out;
    };
    const renderPara = (p) => {
      const pPr = [...p.children].find((c) => local(c) === 'pPr');
      const pStyle = pPr ? [...pPr.children].find((c) => local(c) === 'pStyle')?.getAttribute('w:val') || '' : '';
      const inner = [...p.children].filter((c) => local(c) === 'r').map(renderRun).join('');
      if (/Heading1/i.test(pStyle)) return `<h1>${inner}</h1>`;
      if (/Heading2/i.test(pStyle)) return `<h2>${inner}</h2>`;
      if (/Heading3/i.test(pStyle)) return `<h3>${inner}</h3>`;
      return `<p>${inner || '<br>'}</p>`;
    };
    const body = [...doc.getElementsByTagName('*')].find((n) => local(n) === 'body');
    if (!body) return '<p></p>';
    const htmlParts = [];
    for (const ch of [...body.children]) {
      const nm = local(ch);
      if (nm === 'p') htmlParts.push(renderPara(ch));
      else if (nm === 'tbl') {
        const rows = [...ch.children].filter((c) => local(c) === 'tr').map((tr) => {
          const cells = [...tr.children].filter((c) => local(c) === 'tc').map((tc) => {
            const inner = [...tc.children].filter((c) => local(c) === 'p').map(renderPara).join('');
            return `<td>${inner}</td>`;
          }).join('');
          return `<tr>${cells}</tr>`;
        }).join('');
        htmlParts.push(`<table>${rows}</table>`);
      }
    }
    return sanitizeRichHtml(htmlParts.join('\n'));
  }

  // Export clean multi-page plain-text PDF via pdf-lib
  async function exportTextToPdf(text, title, downloadBlob) {
    const L = window.PDFLib;
    const d = await L.PDFDocument.create();
    const font = await d.embedFont(L.StandardFonts.Helvetica);
    const bold = await d.embedFont(L.StandardFonts.HelveticaBold);
    const W = 595, H = 842, M = 48, lh = 15;
    let page = d.addPage([W, H]), y = H - M;
    page.drawText(winAnsiSafe(title || 'Document').slice(0, 80), { x: M, y, font: bold, size: 16 });
    y -= 28;
    const rawLines = winAnsiSafe(text).split(/\r?\n/);
    for (const rl of rawLines) {
      const words = rl.split(/\s+/);
      let line = '';
      for (const wd of words) {
        const test = line ? line + ' ' + wd : wd;
        if (font.widthOfTextAtSize(test, 10.5) > W - M * 2 && line) {
          if (y < M + 20) { page = d.addPage([W, H]); y = H - M; }
          page.drawText(line, { x: M, y, font, size: 10.5 }); y -= lh;
          line = wd;
        } else line = test;
      }
      if (y < M + 20) { page = d.addPage([W, H]); y = H - M; }
      if (line) page.drawText(line, { x: M, y, font, size: 10.5 });
      y -= lh;
    }
    downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${(title || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
  }

  // ==================== TOOL 1: NOTESPAD STUDIO ====================
  const NOTES_KEY = 'isk_notes_v1';
  const NOTE_TAGS = ['Work', 'Personal', 'Ideas', 'Meeting', 'Scratch'];
  const TAG_COLORS = { Work: '#dbeafe', Personal: '#bbf7d0', Ideas: '#fef08a', Meeting: '#ddd6fe', Scratch: '#fed7aa' };

  T['notes-pad'] = (box, ctx) => {
    const esc = ctx.esc;
    let notes = readLS(NOTES_KEY, null);
    if (!Array.isArray(notes) || !notes.length) {
      notes = [
        {
          id: uid(), title: 'Welcome to Notespad', tag: 'Personal', pinned: true, mode: 'plain',
          body: 'Fast, private offline Notepad saved directly in your browser.\n\nTry:\n- Pin important notes with ★\n- Press F5 (or click Stamp) to insert the date & time\n- Toggle Checklist mode for interactive to-dos\n- Use Find & Replace, Focus Mode, or send straight to Word Studio →\n- Export as .txt, .md, .html, or multi-page .pdf',
          updatedAt: Date.now()
        },
        {
          id: uid(), title: 'Sprint Checklist', tag: 'Work', pinned: false, mode: 'checklist',
          body: '[x] Review API Tester SOAP 1.1/1.2\n[x] Test Visio & Flowchart bounds fix\n[ ] Share quarterly summary PDF\n[ ] Export Workspace Backup JSON',
          updatedAt: Date.now() - 3600000
        }
      ];
      writeLS(NOTES_KEY, notes);
    }
    if (ctx.handoff?.text) {
      const n = { id: uid(), title: 'Imported Note', tag: 'Scratch', pinned: false, mode: 'plain', body: String(ctx.handoff.text), updatedAt: Date.now() };
      notes.unshift(n); writeLS(NOTES_KEY, notes);
    }

    let activeId = notes[0].id;
    let searchQ = '';
    let filterTag = 'ALL'; // ALL | PIN | tag
    let fontSize = 14;
    let wrapOn = true;
    let findOpen = false;
    let focusOn = false;
    let savedAt = Date.now();
    let saveTimer = null;

    const getCur = () => notes.find((n) => n.id === activeId) || notes[0];
    const saveAll = () => { writeLS(NOTES_KEY, notes); savedAt = Date.now(); const sp = box.querySelector('#npSaved'); if (sp) sp.textContent = `✓ Saved ${fmtTime(savedAt)}`; };
    const schedSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveAll, 400); };

    const quickMdHtml = (txt) => esc(txt)
      .replace(/^### (.*)$/gm, '<h3>$1</h3>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^# (.*)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^- (.*)$/gm, '• $1')
      .replace(/\n/g, '<br>');

    const statsText = (str) => {
      const words = (str.trim() ? str.trim().split(/\s+/).length : 0);
      const lines = str ? str.split(/\r?\n/).length : 1;
      const mins = Math.max(1, Math.ceil(words / 200));
      return `${words} words · ${str.length} chars · ${lines} lines · ~${mins} min read`;
    };

    const render = () => {
      const cur = getCur(); activeId = cur.id;
      const filtered = notes
        .filter((n) => filterTag === 'ALL' ? true : (filterTag === 'PIN' ? n.pinned : n.tag === filterTag))
        .filter((n) => !searchQ.trim() || `${n.title} ${n.body} ${n.tag}`.toLowerCase().includes(searchQ.toLowerCase()))
        .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);

      const checklistItems = (cur.body || '').split(/\r?\n/).filter((l) => l.trim());
      const doneCnt = checklistItems.filter((l) => /^\[[xX]\]/.test(l.trim())).length;

      box.innerHTML = `<div class="studio-card np-shell${focusOn ? ' wb-focus-mode' : ''}">
        <div class="np-layout">
          <aside class="np-sidebar">
            <div class="toolbar" style="justify-content:space-between;gap:4px">
              <button type="button" class="btn btn-sm btn-yellow" id="npNewBtn" style="flex:1">+ New Note</button>
              <button type="button" class="btn btn-sm" id="npExpAllBtn" title="Backup all notes JSON">Backup</button>
              <label class="btn btn-sm" style="cursor:pointer" title="Import .txt/.md/.json">Import<input type="file" accept=".txt,.md,.json" id="npImpInp" class="sr-only"></label>
            </div>
            <input class="input" id="npSearch" value="${esc(searchQ)}" placeholder="Search notes…" style="padding:6px 9px;font-size:12px">
            <div class="chip-row" style="gap:4px">
              ${[['ALL', 'All'], ['PIN', '★'], ...NOTE_TAGS.map((t) => [t, t])].map(([v, l]) => `<button type="button" class="api-preset-chip${filterTag === v ? ' active' : ''}" data-ftag="${v}">${l}</button>`).join('')}
            </div>
            <div class="np-list">
              ${filtered.map((n) => `
                <div class="np-item${n.id === activeId ? ' active' : ''}" data-nid="${n.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                    <strong class="np-item-title">${n.pinned ? '★ ' : ''}${esc(n.title || 'Untitled Note')}</strong>
                    <span class="np-tag-dot" style="background:${TAG_COLORS[n.tag] || '#e2e8f0'}">${esc(n.tag)}</span>
                  </div>
                  <div class="np-item-snip">${esc((n.body || '').replace(/\s+/g, ' ').slice(0, 62) || 'Empty note')}</div>
                  <div class="np-item-meta">${fmtDate(n.updatedAt)}</div>
                </div>
              `).join('') || '<div class="small muted">No matching notes.</div>'}
            </div>
          </aside>

          <section class="np-main">
            <div class="wb-filebar">
              <div class="wb-group" style="flex:1;min-width:160px">
                <input class="wb-title-inp" id="npTitle" value="${esc(cur.title)}" placeholder="Note title…">
                <select class="select" id="npTag" style="width:auto;padding:3px 7px;font-size:11.5px">
                  ${NOTE_TAGS.map((t) => `<option value="${t}"${cur.tag === t ? ' selected' : ''}>${t}</option>`).join('')}
                </select>
                <span class="wb-save-pill" id="npSaved">✓ Saved ${fmtTime(savedAt)}</span>
              </div>
              <div class="wb-group">
                <button type="button" class="wb-btn${cur.pinned ? ' active' : ''}" id="npPinBtn" title="Pin note">★</button>
                <button type="button" class="wb-btn" id="npToWordBtn" title="Open in Word Studio">→ Word Studio</button>
                <button type="button" class="wb-btn" id="npFocusBtn" title="Focus mode">${focusOn ? '✕ Exit' : '⛶'}</button>
                <button type="button" class="wb-btn wb-btn-danger" id="npDelBtn" title="Delete note"${notes.length <= 1 ? ' disabled' : ''}>×</button>
              </div>
            </div>

            <div class="wb-topbar">
              <div class="tabs">
                ${[['plain', 'Plain'], ['mono', 'Mono'], ['checklist', 'Checklist'], ['preview', 'Preview']].map(([m, l]) => `<button type="button" class="tab-btn${cur.mode === m ? ' active' : ''}" data-nmode="${m}">${l}</button>`).join('')}
              </div>
              <div class="wb-group">
                <button type="button" class="wb-btn" id="npStampBtn" title="Insert date & time (F5)">Stamp</button>
                <button type="button" class="wb-btn" id="npFindToggle">Find/Replace</button>
                <select class="select" id="npFontSel" style="width:auto;padding:3px 6px;font-size:11.5px" title="Font size">
                  ${[[12, 'S'], [14, 'M'], [16, 'L'], [19, 'XL']].map(([s, l]) => `<option value="${s}"${fontSize === s ? ' selected' : ''}>${l}</option>`).join('')}
                </select>
                <label class="check-row small" style="gap:3px"><input type="checkbox" id="npWrapChk"${wrapOn ? ' checked' : ''}>Wrap</label>
                <select class="select" id="npXformSel" style="width:auto;padding:3px 6px;font-size:11.5px">
                  <option value="">Transform…</option>
                  <option value="upper">UPPERCASE</option>
                  <option value="lower">lowercase</option>
                  <option value="sort">Sort lines</option>
                  <option value="dedupe">Deduplicate lines</option>
                  <option value="trim">Remove blank lines</option>
                </select>
                <select class="select" id="npExpSel" style="width:auto;padding:3px 6px;font-size:11.5px">
                  <option value="">Export…</option>
                  <option value="txt">TXT</option>
                  <option value="md">Markdown (.md)</option>
                  <option value="html">HTML</option>
                  <option value="pdf">PDF</option>
                  <option value="copy">Copy Text</option>
                </select>
              </div>
            </div>

            ${findOpen ? `<div class="api-inline-panel" style="flex-direction:row;flex-wrap:wrap;align-items:center">
              <input class="input" id="npFindIn" placeholder="Find…" style="max-width:180px;padding:4px 8px;font-size:12px">
              <input class="input" id="npRepIn" placeholder="Replace with…" style="max-width:180px;padding:4px 8px;font-size:12px">
              <button type="button" class="btn btn-sm btn-yellow" id="npRepAllBtn">Replace All</button>
              <button type="button" class="btn btn-sm" id="npFindClose">Close</button>
            </div>` : ''}

            ${cur.mode === 'checklist' ? `<div class="np-checklist">
              <div class="toolbar" style="justify-content:space-between">
                <span class="small muted"><strong>${doneCnt}/${checklistItems.length}</strong> completed</span>
                <div style="display:flex;gap:6px;flex:1;max-width:340px">
                  <input class="input" id="npCkAddIn" placeholder="Add checklist item…" style="padding:4px 8px;font-size:12.5px">
                  <button type="button" class="btn btn-sm btn-yellow" id="npCkAddBtn">Add</button>
                </div>
              </div>
              <div class="np-ck-items">
                ${checklistItems.map((ln, idx) => {
                  const checked = /^\[[xX]\]/.test(ln.trim());
                  const text = ln.replace(/^\s*\[[xX ]?\]\s*/, '');
                  return `<div class="np-ck-row"><label class="check-row" style="flex:1;${checked ? 'text-decoration:line-through;opacity:0.6' : ''}"><input type="checkbox" data-ck="${idx}"${checked ? ' checked' : ''}><span>${esc(text)}</span></label><button type="button" class="api-x-btn" data-ckdel="${idx}">×</button></div>`;
                }).join('') || '<div class="small muted">No items yet — add one above!</div>'}
              </div>
            </div>` : cur.mode === 'preview' ? `<div class="md-preview np-preview" style="font-size:${fontSize}px">${quickMdHtml(cur.body)}</div>`
              : `<textarea class="textarea np-textarea${cur.mode === 'mono' ? ' mono' : ''}" id="npArea" style="font-size:${fontSize}px;white-space:${wrapOn ? 'pre-wrap' : 'pre'}" placeholder="Start typing your note…">${esc(cur.body)}</textarea>`}

            <div class="wb-foot small muted">
              <span id="npStats">${statsText(cur.body)}</span>
              <span>Local-only · press <kbd class="kbd">F5</kbd> for timestamp</span>
            </div>
          </section>
        </div>
      </div>`;

      const q = (s) => box.querySelector(s);
      const qa = (s) => box.querySelectorAll(s);

      q('#npNewBtn').onclick = () => {
        const n = { id: uid(), title: 'Untitled Note', tag: filterTag !== 'ALL' && filterTag !== 'PIN' ? filterTag : 'Personal', pinned: false, mode: 'plain', body: '', updatedAt: Date.now() };
        notes.unshift(n); activeId = n.id; saveAll(); render(); q('#npTitle')?.focus();
      };
      q('#npExpAllBtn').onclick = () => ctx.downloadText(JSON.stringify({ app: 'iSmartUtilityKit-Notes', version: 1, notes }, null, 2), `notes-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      q('#npImpInp').onchange = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const txt = await f.text();
        if (f.name.toLowerCase().endsWith('.json')) {
          try {
            const p = JSON.parse(txt);
            const arr = Array.isArray(p.notes) ? p.notes : (Array.isArray(p) ? p : null);
            if (!arr) throw new Error('Expected notes array');
            notes = [...arr, ...notes]; activeId = notes[0].id; saveAll(); ctx.toast(`Imported ${arr.length} notes`); render();
          } catch (err) { ctx.toast('Import failed: ' + err.message); }
        } else {
          const n = { id: uid(), title: f.name.replace(/\.(txt|md)$/i, ''), tag: 'Scratch', pinned: false, mode: 'plain', body: txt, updatedAt: Date.now() };
          notes.unshift(n); activeId = n.id; saveAll(); ctx.toast(`Imported "${n.title}"`); render();
        }
      };
      q('#npSearch').oninput = (e) => { const pos = e.target.selectionStart; searchQ = e.target.value; render(); const ns = q('#npSearch'); if (ns) { ns.focus(); try { ns.setSelectionRange(pos, pos); } catch {} } };
      qa('[data-ftag]').forEach((b) => { b.onclick = () => { filterTag = b.dataset.ftag; render(); }; });
      qa('[data-nid]').forEach((el) => { el.onclick = () => { activeId = el.dataset.nid; render(); }; });

      q('#npTitle').oninput = (e) => { cur.title = e.target.value; cur.updatedAt = Date.now(); schedSave(); };
      q('#npTag').onchange = (e) => { cur.tag = e.target.value; cur.updatedAt = Date.now(); saveAll(); render(); };
      q('#npPinBtn').onclick = () => { cur.pinned = !cur.pinned; saveAll(); render(); };
      q('#npFocusBtn').onclick = () => { focusOn = !focusOn; render(); };
      q('#npDelBtn').onclick = () => { if (notes.length <= 1) return; notes = notes.filter((x) => x.id !== cur.id); activeId = notes[0].id; saveAll(); render(); ctx.toast('Deleted note'); };
      q('#npToWordBtn').onclick = () => ctx.sendTo('word-processor', { title: cur.title, text: cur.body }, 'Opened note in Word Studio');
      qa('[data-nmode]').forEach((b) => { b.onclick = () => { cur.mode = b.dataset.nmode; saveAll(); render(); }; });
      q('#npFontSel').onchange = (e) => { fontSize = Number(e.target.value); render(); };
      q('#npWrapChk').onchange = (e) => { wrapOn = e.target.checked; render(); };
      q('#npFindToggle').onclick = () => { findOpen = !findOpen; render(); };
      if (findOpen) {
        q('#npFindClose').onclick = () => { findOpen = false; render(); };
        q('#npRepAllBtn').onclick = () => {
          const f = q('#npFindIn').value, r = q('#npRepIn').value;
          if (!f) return;
          const cnt = cur.body.split(f).length - 1;
          cur.body = cur.body.split(f).join(r); cur.updatedAt = Date.now(); saveAll(); render();
          ctx.toast(`Replaced ${cnt} occurrence(s)`);
        };
      }
      const stamp = () => {
        const s = new Date().toLocaleString();
        const ta = q('#npArea');
        if (ta) {
          const st = ta.selectionStart ?? cur.body.length;
          cur.body = cur.body.slice(0, st) + s + cur.body.slice(ta.selectionEnd ?? st);
        } else cur.body += `\n${s}`;
        cur.updatedAt = Date.now(); saveAll(); render();
      };
      q('#npStampBtn').onclick = stamp;
      q('#npXformSel').onchange = (e) => {
        const v = e.target.value; e.target.value = ''; if (!v) return;
        if (v === 'upper') cur.body = cur.body.toUpperCase();
        else if (v === 'lower') cur.body = cur.body.toLowerCase();
        else if (v === 'sort') cur.body = cur.body.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n');
        else if (v === 'dedupe') cur.body = [...new Set(cur.body.split(/\r?\n/))].join('\n');
        else if (v === 'trim') cur.body = cur.body.split(/\r?\n/).filter((l) => l.trim()).join('\n');
        cur.updatedAt = Date.now(); saveAll(); render();
      };
      q('#npExpSel').onchange = async (e) => {
        const v = e.target.value; e.target.value = ''; if (!v) return;
        const slug = (cur.title || 'note').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        if (v === 'txt') ctx.downloadText(cur.body, `${slug}.txt`);
        else if (v === 'md') ctx.downloadText(`# ${cur.title}\n\n${cur.body}`, `${slug}.md`, 'text/markdown');
        else if (v === 'html') ctx.downloadText(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(cur.title)}</title></head><body style="max-width:720px;margin:40px auto;font-family:system-ui,sans-serif;line-height:1.6"><h1>${esc(cur.title)}</h1><div>${quickMdHtml(cur.body)}</div></body></html>`, `${slug}.html`, 'text/html');
        else if (v === 'pdf') await exportTextToPdf(cur.body, cur.title, ctx.downloadBlob);
        else if (v === 'copy') { navigator.clipboard?.writeText(cur.body).catch(() => {}); ctx.toast('Copied note'); }
      };

      const ta = q('#npArea');
      if (ta) {
        ta.oninput = () => { cur.body = ta.value; cur.updatedAt = Date.now(); q('#npStats').textContent = statsText(cur.body); schedSave(); };
        ta.onkeydown = (e) => { if (e.key === 'F5') { e.preventDefault(); stamp(); } };
      }
      const ckAdd = q('#npCkAddBtn');
      if (ckAdd) {
        const addFn = () => {
          const v = q('#npCkAddIn').value.trim(); if (!v) return;
          cur.body = (cur.body.trim() ? cur.body + '\n' : '') + `[ ] ${v}`;
          cur.updatedAt = Date.now(); saveAll(); render();
        };
        ckAdd.onclick = addFn;
        q('#npCkAddIn').onkeydown = (e) => { if (e.key === 'Enter') addFn(); };
        qa('[data-ck]').forEach((cb) => {
          cb.onchange = () => {
            const lines = (cur.body || '').split(/\r?\n/).filter((l) => l.trim());
            const i = Number(cb.dataset.ck);
            lines[i] = (cb.checked ? '[x] ' : '[ ] ') + lines[i].replace(/^\s*\[[xX ]?\]\s*/, '');
            cur.body = lines.join('\n'); cur.updatedAt = Date.now(); saveAll(); render();
          };
        });
        qa('[data-ckdel]').forEach((b) => {
          b.onclick = () => {
            const lines = (cur.body || '').split(/\r?\n/).filter((l) => l.trim());
            lines.splice(Number(b.dataset.ckdel), 1);
            cur.body = lines.join('\n'); cur.updatedAt = Date.now(); saveAll(); render();
          };
        });
      }
    };

    if (ctx.droppedFile) {
      ctx.droppedFile.text().then((txt) => {
        const n = { id: uid(), title: ctx.droppedFile.name.replace(/\.(txt|md|log|eml)$/i, ''), tag: 'Scratch', pinned: false, mode: 'plain', body: txt, updatedAt: Date.now() };
        notes.unshift(n); activeId = n.id; saveAll(); render();
      }).catch(() => {});
    }
    render();
  };

  // ==================== TOOL 2: WORD / DOCUMENT STUDIO (.docx import/export via JSZip) ====================
  const DOCS_KEY = 'isk_word_docs_v1';
  const WORD_TEMPLATES = {
    blank: { title: 'Untitled Document', html: '<p>Start writing your document here…</p>' },
    letter: {
      title: 'Business Letter',
      html: `<p><strong>Your Company Name</strong><br>123 MG Road, Bengaluru 560001<br>hello@example.com</p><p>${new Date().toLocaleDateString()}</p><p><strong>To:</strong><br>Client Name<br>Company Name</p><p>Dear Client,</p><p>Thank you for partnering with us. We are pleased to confirm the project scope, delivery schedule, and next milestones outlined below.</p><ul><li>Phase 1: Discovery &amp; Design Approval</li><li>Phase 2: Implementation &amp; Testing</li><li>Phase 3: Final Handover &amp; Documentation</li></ul><p>Please let us know if you have any questions or would like to schedule a walkthrough.</p><p>Warm regards,<br><strong>Your Name</strong><br>Director</p>`
    },
    minutes: {
      title: 'Meeting Minutes',
      html: `<h1>Team Sync — Meeting Minutes</h1><p><strong>Date:</strong> ${new Date().toLocaleDateString()} &nbsp;|&nbsp; <strong>Facilitator:</strong> Name &nbsp;|&nbsp; <strong>Attendees:</strong> Asha, Rohan, Maya</p><hr><h2>Agenda</h2><ol><li>Project status update</li><li>Open blockers &amp; dependencies</li><li>Action items for next week</li></ol><h2>Action Items</h2><table><thead><tr><th>Task</th><th>Owner</th><th>Due Date</th><th>Status</th></tr></thead><tbody><tr><td>Finalize PDF security testing</td><td>Rohan</td><td>Friday</td><td>In Progress</td></tr><tr><td>Share v3.2 release notes</td><td>Asha</td><td>Monday</td><td>Pending</td></tr></tbody></table>`
    },
    proposal: {
      title: 'Project Proposal',
      html: `<h1>Project Proposal</h1><blockquote>Executive Summary: Deliver a privacy-first local utility suite built for speed, offline reliability, and zero data uploads.</blockquote><h2>1. Objectives</h2><p>Outline the primary goals, measurable outcomes, and success criteria for the engagement.</p><h2>2. Deliverables &amp; Timeline</h2><table><thead><tr><th>Milestone</th><th>Deliverable</th><th>Timeline</th></tr></thead><tbody><tr><td>M1</td><td>Architecture &amp; Prototype</td><td>Week 1–2</td></tr><tr><td>M2</td><td>Core Build &amp; QA</td><td>Week 3–4</td></tr><tr><td>M3</td><td>Deployment &amp; Training</td><td>Week 5</td></tr></tbody></table><h2>3. Investment</h2><p>Provide a transparent cost breakdown, payment terms, and optional support retainer.</p>`
    },
    sop: {
      title: 'Standard Operating Procedure',
      html: `<h1>SOP: Document Approval Workflow</h1><p><strong>Document ID:</strong> SOP-014 &nbsp;|&nbsp; <strong>Version:</strong> 1.0 &nbsp;|&nbsp; <strong>Owner:</strong> Operations</p><h2>Purpose</h2><p>Establish a repeatable process for drafting, reviewing, securing, and archiving official documents.</p><h2>Procedure</h2><ol><li>Draft the document using the approved template.</li><li>Complete peer review and record sign-off in the approval log.</li><li>Export to <strong>.docx</strong> for archival and <strong>Password-Protected PDF</strong> for external distribution.</li></ol>`
    }
  };

  T['word-processor'] = (box, ctx) => {
    const esc = ctx.esc;
    let store = readLS(DOCS_KEY, null);
    if (!store || !Array.isArray(store.docs) || !store.docs.length) {
      store = {
        activeId: 'doc_welcome',
        docs: [{ id: 'doc_welcome', ...clone(WORD_TEMPLATES.proposal), header: 'iSmartUtilityKit Word Studio', footer: 'Confidential · Created offline', pageSize: 'A4', orient: 'portrait', margins: 'normal', watermark: '', updatedAt: Date.now(), savedAt: Date.now() }],
        drafts: []
      };
      writeLS(DOCS_KEY, store);
    }
    if (ctx.handoff?.text || ctx.handoff?.html) {
      const h = ctx.handoff.html ? sanitizeRichHtml(ctx.handoff.html) : String(ctx.handoff.text).split(/\r?\n\r?\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
      const nd = { id: uid(), title: ctx.handoff.title || 'From Notespad', html: h, header: '', footer: '', pageSize: 'A4', orient: 'portrait', margins: 'normal', watermark: '', updatedAt: Date.now(), savedAt: Date.now() };
      store.docs.unshift(nd); store.activeId = nd.id; writeLS(DOCS_KEY, store);
    }

    let ribbonTab = 'home'; // home | insert | layout | file
    let drawerOpen = false;
    let outlineOpen = false;
    let findOpen = false;
    let tblPickerOpen = false;
    let zoom = 100;
    let spellOn = true;
    let focusOn = false;
    let dirty = false;
    let saveTimer = null;

    const getDoc = () => store.docs.find((d) => d.id === store.activeId) || store.docs[0];
    const persist = () => writeLS(DOCS_KEY, store);
    const saveNow = (silent = false) => {
      const d = getDoc(); const ed = box.querySelector('#wpEditor');
      if (ed) d.html = ed.innerHTML;
      d.updatedAt = Date.now(); d.savedAt = Date.now(); dirty = false; persist();
      const sp = box.querySelector('#wpSavePill');
      if (sp) { sp.textContent = `✓ Saved ${fmtTime(d.savedAt)}`; sp.className = 'wb-save-pill'; }
      if (!silent) ctx.toast(`Saved "${d.title}"`);
    };
    const schedDraft = () => {
      dirty = true;
      const sp = box.querySelector('#wpSavePill');
      if (sp) { sp.textContent = '● Editing…'; sp.className = 'wb-save-pill dirty'; }
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const d = getDoc(); const ed = box.querySelector('#wpEditor');
        if (ed) d.html = ed.innerHTML;
        d.updatedAt = Date.now(); persist();
        if (sp) sp.textContent = `● Draft ${fmtTime(d.updatedAt)}`;
      }, 650);
    };

    const exec = (cmd, val = null) => {
      const ed = box.querySelector('#wpEditor'); if (!ed) return;
      ed.focus();
      try { document.execCommand(cmd, false, val); } catch {}
      schedDraft();
      updateOutline();
      updateStats();
    };

    const updateOutline = () => {
      const ol = box.querySelector('#wpOutlineList'); if (!ol) return;
      const ed = box.querySelector('#wpEditor'); if (!ed) return;
      const hs = [...ed.querySelectorAll('h1, h2, h3')];
      ol.innerHTML = hs.map((h, i) => `<button type="button" class="wp-ol-item wp-ol-${h.tagName.toLowerCase()}" data-hi="${i}">${esc(h.textContent.trim() || '(Heading)')}</button>`).join('') || '<div class="small muted">Add H1/H2/H3 headings to see live outline.</div>';
      ol.querySelectorAll('[data-hi]').forEach((b) => { b.onclick = () => hs[Number(b.dataset.hi)]?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    };

    const updateStats = () => {
      const ed = box.querySelector('#wpEditor'); const st = box.querySelector('#wpStats'); if (!ed || !st) return;
      const txt = (ed.innerText || '').trim();
      const words = txt ? txt.split(/\s+/).length : 0;
      const pages = Math.max(1, Math.ceil(words / 420));
      const mins = Math.max(1, Math.ceil(words / 200));
      st.textContent = `${words} words · ${txt.length} chars · ~${pages} page${pages > 1 ? 's' : ''} · ~${mins} min read`;
    };

    const render = () => {
      const doc = getDoc(); store.activeId = doc.id;
      const dims = doc.pageSize === 'Letter' ? [816, 1056] : doc.pageSize === 'Legal' ? [816, 1344] : [794, 1123];
      const pw = doc.orient === 'landscape' ? dims[1] : dims[0];
      const ph = doc.orient === 'landscape' ? dims[0] : dims[1];
      const padPx = doc.margins === 'narrow' ? 40 : (doc.margins === 'wide' ? 96 : 68);

      box.innerHTML = `<div class="studio-card wp-shell${focusOn ? ' wb-focus-mode' : ''}">
        <div class="wb-filebar">
          <div class="wb-group" style="flex:1;min-width:170px">
            <span class="wb-mode-badge" style="background:var(--blue)">WORD STUDIO</span>
            <input class="wb-title-inp" id="wpTitle" value="${esc(doc.title)}" aria-label="Document title">
            <span class="wb-save-pill${dirty ? ' dirty' : ''}" id="wpSavePill">${dirty ? '● Draft ' + fmtTime(doc.updatedAt) : '✓ Saved ' + fmtTime(doc.savedAt)}</span>
          </div>
          <div class="wb-group">
            <button type="button" class="wb-btn" id="wpNewBtn">+ New</button>
            <button type="button" class="wb-btn wb-btn-primary" id="wpSaveBtn" title="Save (Ctrl+S)">Save</button>
            <button type="button" class="wb-btn" id="wpDocsBtn">Docs &amp; Drafts (${store.docs.length + (store.drafts?.length || 0)})</button>
            <button type="button" class="wb-btn" id="wpOutlineBtn">${outlineOpen ? 'Hide Outline' : 'Outline'}</button>
            <button type="button" class="wb-btn" id="wpFocusBtn">${focusOn ? '✕ Exit' : '⛶'}</button>
          </div>
        </div>

        <div class="wp-ribbon">
          <div class="tabs">
            ${[['home', 'Home'], ['insert', 'Insert'], ['layout', 'Layout'], ['file', 'File (Export / Import)']].map(([id, l]) => `<button type="button" class="tab-btn${ribbonTab === id ? ' active' : ''}" data-rt="${id}">${l}</button>`).join('')}
          </div>
          <div class="wp-ribbon-body">
            ${ribbonTab === 'home' ? `
              <button type="button" class="wb-btn" data-cmd="undo" title="Undo">↩</button>
              <button type="button" class="wb-btn" data-cmd="redo" title="Redo">↪</button>
              <select class="select wp-sel" id="wpBlockSel">
                <option value="P">Normal</option><option value="H1">Heading 1</option><option value="H2">Heading 2</option><option value="H3">Heading 3</option><option value="BLOCKQUOTE">Quote</option><option value="PRE">Code Block</option>
              </select>
              <select class="select wp-sel" id="wpFontFam">
                <option value="system-ui, sans-serif">Sans</option><option value="Georgia, serif">Serif</option><option value="'Times New Roman', serif">Times</option><option value="ui-monospace, monospace">Mono</option>
              </select>
              <select class="select wp-sel" id="wpFontSz" title="Font size">
                <option value="2">11pt</option><option value="3" selected>12pt</option><option value="4">14pt</option><option value="5">18pt</option><option value="6">24pt</option><option value="7">32pt</option>
              </select>
              <button type="button" class="wb-btn" data-cmd="bold"><b>B</b></button>
              <button type="button" class="wb-btn" data-cmd="italic"><i>I</i></button>
              <button type="button" class="wb-btn" data-cmd="underline"><u>U</u></button>
              <button type="button" class="wb-btn" data-cmd="strikeThrough"><s>S</s></button>
              <button type="button" class="wb-btn" data-cmd="subscript">x₂</button>
              <button type="button" class="wb-btn" data-cmd="superscript">x²</button>
              <label class="wb-prop small" title="Text color">A<input type="color" id="wpFore" value="#0f172a"></label>
              <label class="wb-prop small" title="Highlight">🖍<input type="color" id="wpHilite" value="#fef08a"></label>
              <button type="button" class="wb-btn" data-cmd="justifyLeft" title="Align Left">≡L</button>
              <button type="button" class="wb-btn" data-cmd="justifyCenter" title="Center">≡C</button>
              <button type="button" class="wb-btn" data-cmd="justifyRight" title="Align Right">≡R</button>
              <button type="button" class="wb-btn" data-cmd="justifyFull" title="Justify">≡J</button>
              <button type="button" class="wb-btn" data-cmd="insertUnorderedList">• List</button>
              <button type="button" class="wb-btn" data-cmd="insertOrderedList">1. List</button>
              <button type="button" class="wb-btn" data-cmd="outdent">⇤</button>
              <button type="button" class="wb-btn" data-cmd="indent">⇥</button>
              <button type="button" class="wb-btn" data-cmd="removeFormat" title="Clear formatting">Clear Fmt</button>
              <button type="button" class="wb-btn" id="wpFindBtn">Find</button>` : ''}
            ${ribbonTab === 'insert' ? `
              <button type="button" class="wb-btn" id="wpInsTblBtn">⊞ Table</button>
              <label class="wb-btn" style="cursor:pointer">🖼 Image<input type="file" accept="image/*" id="wpInsImg" class="sr-only"></label>
              <button type="button" class="wb-btn" id="wpInsLinkBtn">🔗 Link</button>
              <button type="button" class="wb-btn" data-cmd="insertHorizontalRule">— Divider</button>
              <button type="button" class="wb-btn" id="wpInsBreakBtn">↵ Page Break</button>
              <button type="button" class="wb-btn" id="wpInsCalloutBtn">▣ Callout</button>
              <button type="button" class="wb-btn" id="wpInsDateBtn">📅 Date</button>
              <button type="button" class="wb-btn" id="wpInsSigBtn">✍ Signature</button>
              <input class="input" id="wpHdrInp" value="${esc(doc.header || '')}" placeholder="Header text…" style="max-width:160px;padding:3px 7px;font-size:11.5px">
              <input class="input" id="wpFtrInp" value="${esc(doc.footer || '')}" placeholder="Footer text…" style="max-width:160px;padding:3px 7px;font-size:11.5px">` : ''}
            ${ribbonTab === 'layout' ? `
              <select class="select wp-sel" id="wpSizeSel"><option value="A4"${doc.pageSize === 'A4' ? ' selected' : ''}>A4</option><option value="Letter"${doc.pageSize === 'Letter' ? ' selected' : ''}>Letter</option><option value="Legal"${doc.pageSize === 'Legal' ? ' selected' : ''}>Legal</option></select>
              <select class="select wp-sel" id="wpOrientSel"><option value="portrait"${doc.orient !== 'landscape' ? ' selected' : ''}>Portrait</option><option value="landscape"${doc.orient === 'landscape' ? ' selected' : ''}>Landscape</option></select>
              <select class="select wp-sel" id="wpMarginSel"><option value="narrow"${doc.margins === 'narrow' ? ' selected' : ''}>Narrow Margins</option><option value="normal"${doc.margins === 'normal' ? ' selected' : ''}>Normal Margins</option><option value="wide"${doc.margins === 'wide' ? ' selected' : ''}>Wide Margins</option></select>
              <input class="input" id="wpWmInp" value="${esc(doc.watermark || '')}" placeholder="Watermark (e.g. DRAFT)" style="max-width:160px;padding:3px 7px;font-size:11.5px">
              <select class="select wp-sel" id="wpZoomSel">${[75, 90, 100, 115, 130, 150].map((z) => `<option value="${z}"${zoom === z ? ' selected' : ''}>${z}%</option>`).join('')}</select>
              <label class="check-row small"><input type="checkbox" id="wpSpellChk"${spellOn ? ' checked' : ''}>Spellcheck</label>` : ''}
            ${ribbonTab === 'file' ? `
              <select class="select wp-sel" id="wpTplSel"><option value="">Templates…</option>${Object.entries(WORD_TEMPLATES).map(([k, v]) => `<option value="${k}">${v.title}</option>`).join('')}</select>
              <button type="button" class="wb-btn wb-btn-primary" id="wpExDocx">Export .docx (Word)</button>
              <button type="button" class="wb-btn" id="wpPrintPdf">Print / Save PDF</button>
              <button type="button" class="wb-btn" id="wpExPdf">Download PDF</button>
              <button type="button" class="wb-btn" id="wpExHtml">HTML</button>
              <button type="button" class="wb-btn" id="wpExRtf">RTF</button>
              <button type="button" class="wb-btn" id="wpExMd">MD</button>
              <button type="button" class="wb-btn" id="wpExTxt">TXT</button>
              <label class="wb-btn" style="cursor:pointer">Import .docx / .html / .txt<input type="file" accept=".docx,.html,.htm,.txt,.md,.json" id="wpImpInp" class="sr-only"></label>` : ''}
          </div>
        </div>

        ${drawerOpen ? `<div class="wb-pop-panel">
          <div class="toolbar" style="justify-content:space-between;margin-bottom:8px">
            <strong>Saved Documents &amp; Draft Snapshots</strong>
            <div class="toolbar" style="gap:6px">
              <button type="button" class="btn btn-sm btn-yellow" id="wpSnapBtn">+ Save Snapshot</button>
              <button type="button" class="btn btn-sm" id="wpCloseDrw">Close</button>
            </div>
          </div>
          <div class="wb-doc-list">
            ${store.docs.map((d) => `<div class="wb-doc-row${d.id === store.activeId ? ' active' : ''}">
              <div style="flex:1"><strong>${esc(d.title)}</strong><div class="small muted">Saved ${fmtDate(d.savedAt || d.updatedAt)} · ${d.pageSize}</div></div>
              <button type="button" class="wb-btn" data-odoc="${d.id}">Open</button>
              <button type="button" class="wb-btn" data-dupdoc="${d.id}">Dup</button>
              <button type="button" class="wb-btn wb-btn-danger" data-deldoc="${d.id}"${store.docs.length <= 1 ? ' disabled' : ''}>×</button>
            </div>`).join('')}
            ${(store.drafts || []).map((v) => `<div class="wb-doc-row">
              <div style="flex:1"><strong>Draft: ${esc(v.title)}</strong><div class="small muted">${fmtDate(v.savedAt)}</div></div>
              <button type="button" class="wb-btn" data-rdraft="${v.id}">Restore</button>
            </div>`).join('')}
          </div>
        </div>` : ''}

        ${tblPickerOpen ? `<div class="api-inline-panel" style="flex-direction:row;align-items:center;flex-wrap:wrap">
          <span class="small"><strong>Insert Table:</strong></span>
          <label class="small">Rows <input type="number" class="input" id="wpTblR" value="3" min="1" max="15" style="width:60px;display:inline;padding:3px 6px"></label>
          <label class="small">Cols <input type="number" class="input" id="wpTblC" value="3" min="1" max="10" style="width:60px;display:inline;padding:3px 6px"></label>
          <button type="button" class="btn btn-sm btn-yellow" id="wpTblGo">Insert</button>
          <button type="button" class="btn btn-sm" id="wpTblCancel">Cancel</button>
        </div>` : ''}

        ${findOpen ? `<div class="api-inline-panel" style="flex-direction:row;align-items:center;flex-wrap:wrap">
          <input class="input" id="wpFindIn" placeholder="Find text…" style="max-width:180px;padding:4px 8px;font-size:12px">
          <input class="input" id="wpRepIn" placeholder="Replace with…" style="max-width:180px;padding:4px 8px;font-size:12px">
          <button type="button" class="btn btn-sm btn-yellow" id="wpRepBtn">Replace All</button>
          <button type="button" class="btn btn-sm" id="wpFindClose">Close</button>
        </div>` : ''}

        <div class="wp-desk-wrap${outlineOpen ? ' with-outline' : ''}">
          ${outlineOpen ? `<aside class="wp-outline"><strong>Outline</strong><div id="wpOutlineList"></div></aside>` : ''}
          <div class="wp-desk">
            <div class="wp-page" style="width:${pw}px;min-height:${Math.round(ph * 0.72)}px;padding:${padPx}px;transform:scale(${zoom / 100});transform-origin:top center">
              ${doc.watermark ? `<div class="wp-watermark">${esc(doc.watermark)}</div>` : ''}
              ${doc.header ? `<div class="wp-page-hdr">${esc(doc.header)}</div>` : ''}
              <div class="wp-editor" id="wpEditor" contenteditable="true" spellcheck="${spellOn}">${sanitizeRichHtml(doc.html)}</div>
              ${doc.footer ? `<div class="wp-page-ftr">${esc(doc.footer)}</div>` : ''}
            </div>
          </div>
        </div>

        <div class="wb-foot small muted">
          <span id="wpStats">0 words</span>
          <span>Real <strong>.docx</strong> export/import powered offline by JSZip · <kbd class="kbd">Ctrl+S</kbd> Save</span>
        </div>
      </div>`;

      const q = (s) => box.querySelector(s);
      const qa = (s) => box.querySelectorAll(s);

      q('#wpTitle').oninput = (e) => { doc.title = e.target.value; schedDraft(); };
      q('#wpNewBtn').onclick = () => {
        saveNow(true);
        const nd = { id: uid(), ...clone(WORD_TEMPLATES.blank), header: '', footer: '', pageSize: 'A4', orient: 'portrait', margins: 'normal', watermark: '', updatedAt: Date.now(), savedAt: Date.now() };
        store.docs.unshift(nd); store.activeId = nd.id; persist(); render();
      };
      q('#wpSaveBtn').onclick = () => saveNow(false);
      q('#wpDocsBtn').onclick = () => { saveNow(true); drawerOpen = !drawerOpen; render(); };
      q('#wpOutlineBtn').onclick = () => { outlineOpen = !outlineOpen; render(); };
      q('#wpFocusBtn').onclick = () => { focusOn = !focusOn; render(); };
      qa('[data-rt]').forEach((b) => { b.onclick = () => { saveNow(true); ribbonTab = b.dataset.rt; render(); }; });
      qa('[data-cmd]').forEach((b) => { b.onclick = () => exec(b.dataset.cmd); });

      const blk = q('#wpBlockSel'); if (blk) blk.onchange = () => exec('formatBlock', blk.value);
      const ff = q('#wpFontFam'); if (ff) ff.onchange = () => exec('fontName', ff.value);
      const fs = q('#wpFontSz'); if (fs) fs.onchange = () => exec('fontSize', fs.value);
      const fc = q('#wpFore'); if (fc) fc.oninput = () => exec('foreColor', fc.value);
      const hl = q('#wpHilite'); if (hl) hl.oninput = () => exec('hiliteColor', hl.value);
      const fb = q('#wpFindBtn'); if (fb) fb.onclick = () => { findOpen = !findOpen; render(); };

      if (findOpen) {
        q('#wpFindClose').onclick = () => { findOpen = false; render(); };
        q('#wpRepBtn').onclick = () => {
          const f = q('#wpFindIn').value, r = q('#wpRepIn').value; if (!f) return;
          const ed = q('#wpEditor');
          ed.innerHTML = sanitizeRichHtml(ed.innerHTML.split(esc(f)).join(esc(r)));
          saveNow(false); render();
        };
      }

      const itb = q('#wpInsTblBtn'); if (itb) itb.onclick = () => { tblPickerOpen = !tblPickerOpen; render(); };
      if (tblPickerOpen) {
        q('#wpTblCancel').onclick = () => { tblPickerOpen = false; render(); };
        q('#wpTblGo').onclick = () => {
          const rows = Math.max(1, Math.min(15, Number(q('#wpTblR').value) || 3));
          const cols = Math.max(1, Math.min(10, Number(q('#wpTblC').value) || 3));
          let tbl = '<table><thead><tr>' + Array.from({ length: cols }, (_, c) => `<th>Header ${c + 1}</th>`).join('') + '</tr></thead><tbody>';
          for (let r = 1; r < rows; r++) tbl += '<tr>' + Array.from({ length: cols }, () => '<td>Cell</td>').join('') + '</tr>';
          tbl += '</tbody></table><p><br></p>';
          tblPickerOpen = false; render(); exec('insertHTML', tbl);
        };
      }
      const ii = q('#wpInsImg');
      if (ii) ii.onchange = (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = () => exec('insertHTML', `<p><img src="${fr.result}" style="max-width:100%;height:auto;border-radius:6px" alt="${esc(f.name)}"></p>`);
        fr.readAsDataURL(f);
      };
      const il = q('#wpInsLinkBtn'); if (il) il.onclick = () => { const u = 'https://example.com'; exec('insertHTML', `<a href="${u}" target="_blank" rel="noopener">Link text</a>`); ctx.toast('Inserted link — click to edit'); };
      const brk = q('#wpInsBreakBtn'); if (brk) brk.onclick = () => exec('insertHTML', '<div class="wp-page-break" contenteditable="false">— Page Break —</div><p><br></p>');
      const cal = q('#wpInsCalloutBtn'); if (cal) cal.onclick = () => exec('insertHTML', '<blockquote><strong>Note:</strong> Highlight key insight or callout here.</blockquote><p><br></p>');
      const dt = q('#wpInsDateBtn'); if (dt) dt.onclick = () => exec('insertText', new Date().toLocaleDateString());
      const sig = q('#wpInsSigBtn'); if (sig) sig.onclick = () => exec('insertHTML', '<p><br>___________________________<br><strong>Authorized Signature</strong><br>Date: ' + esc(new Date().toLocaleDateString()) + '</p>');
      const hi = q('#wpHdrInp'); if (hi) hi.oninput = () => { doc.header = hi.value; schedDraft(); const phd = q('.wp-page-hdr'); if (phd) phd.textContent = doc.header; };
      const fi = q('#wpFtrInp'); if (fi) fi.oninput = () => { doc.footer = fi.value; schedDraft(); const pft = q('.wp-page-ftr'); if (pft) pft.textContent = doc.footer; };

      const sz = q('#wpSizeSel'); if (sz) sz.onchange = () => { doc.pageSize = sz.value; saveNow(true); render(); };
      const or = q('#wpOrientSel'); if (or) or.onchange = () => { doc.orient = or.value; saveNow(true); render(); };
      const mg = q('#wpMarginSel'); if (mg) mg.onchange = () => { doc.margins = mg.value; saveNow(true); render(); };
      const wm = q('#wpWmInp'); if (wm) wm.oninput = () => { doc.watermark = wm.value; schedDraft(); };
      const zm = q('#wpZoomSel'); if (zm) zm.onchange = () => { zoom = Number(zm.value); render(); };
      const sp = q('#wpSpellChk'); if (sp) sp.onchange = () => { spellOn = sp.checked; render(); };

      const tpl = q('#wpTplSel');
      if (tpl) tpl.onchange = () => {
        const k = tpl.value; if (!k || !WORD_TEMPLATES[k]) return;
        doc.title = WORD_TEMPLATES[k].title; doc.html = WORD_TEMPLATES[k].html;
        tpl.value = ''; saveNow(true); render(); ctx.toast(`Loaded ${doc.title}`);
      };
      const slug = () => (doc.title || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const exDocx = q('#wpExDocx');
      if (exDocx) exDocx.onclick = async () => {
        try {
          saveNow(true);
          const bytes = await exportHtmlToDocx(q('#wpEditor').innerHTML, doc);
          ctx.downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `${slug()}.docx`);
        } catch (e) { ctx.toast('DOCX export failed: ' + e.message); }
      };
      const prPdf = q('#wpPrintPdf'); if (prPdf) prPdf.onclick = () => { saveNow(true); window.print(); };
      const exPdf = q('#wpExPdf'); if (exPdf) exPdf.onclick = () => exportTextToPdf(q('#wpEditor').innerText, doc.title, ctx.downloadBlob);
      const exHtml = q('#wpExHtml'); if (exHtml) exHtml.onclick = () => ctx.downloadText(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(doc.title)}</title><style>body{max-width:780px;margin:40px auto;font-family:system-ui,sans-serif;line-height:1.65;color:#111}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:6px 10px}blockquote{border-left:4px solid #3554f5;margin:12px 0;padding:6px 14px;background:#f8fafc}</style></head><body>${q('#wpEditor').innerHTML}</body></html>`, `${slug()}.html`, 'text/html');
      const exRtf = q('#wpExRtf'); if (exRtf) exRtf.onclick = () => ctx.downloadText(htmlToRtf(q('#wpEditor').innerHTML, doc.title), `${slug()}.rtf`, 'application/rtf');
      const exMd = q('#wpExMd'); if (exMd) exMd.onclick = () => ctx.downloadText(htmlToMarkdown(q('#wpEditor').innerHTML), `${slug()}.md`, 'text/markdown');
      const exTxt = q('#wpExTxt'); if (exTxt) exTxt.onclick = () => ctx.downloadText(q('#wpEditor').innerText, `${slug()}.txt`);
      const imp = q('#wpImpInp');
      if (imp) imp.onchange = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const nm = f.name.toLowerCase();
        try {
          if (nm.endsWith('.docx')) {
            doc.html = await importDocxToHtml(await f.arrayBuffer());
            doc.title = f.name.replace(/\.docx$/i, '');
          } else if (nm.endsWith('.html') || nm.endsWith('.htm')) {
            doc.html = sanitizeRichHtml(await f.text());
            doc.title = f.name.replace(/\.html?$/i, '');
          } else if (nm.endsWith('.json')) {
            const j = JSON.parse(await f.text());
            doc.html = sanitizeRichHtml(j.html || ''); doc.title = j.title || doc.title;
          } else {
            doc.html = (await f.text()).split(/\r?\n\r?\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
            doc.title = f.name.replace(/\.(txt|md)$/i, '');
          }
          saveNow(true); render(); ctx.toast(`Imported ${f.name}`);
        } catch (err) { ctx.toast('Import failed: ' + err.message); }
      };

      if (drawerOpen) {
        q('#wpCloseDrw').onclick = () => { drawerOpen = false; render(); };
        q('#wpSnapBtn').onclick = () => {
          store.drafts = [{ id: uid(), title: doc.title, html: q('#wpEditor').innerHTML, savedAt: Date.now() }, ...(store.drafts || [])].slice(0, 10);
          persist(); render(); ctx.toast('Saved draft snapshot');
        };
        qa('[data-odoc]').forEach((b) => { b.onclick = () => { store.activeId = b.dataset.odoc; drawerOpen = false; persist(); render(); }; });
        qa('[data-dupdoc]').forEach((b) => {
          b.onclick = () => {
            const f = store.docs.find((x) => x.id === b.dataset.dupdoc); if (!f) return;
            store.docs.unshift({ ...clone(f), id: uid(), title: f.title + ' (Copy)', savedAt: Date.now(), updatedAt: Date.now() });
            persist(); render();
          };
        });
        qa('[data-deldoc]').forEach((b) => {
          b.onclick = () => {
            if (store.docs.length <= 1) return;
            store.docs = store.docs.filter((x) => x.id !== b.dataset.deldoc);
            if (store.activeId === b.dataset.deldoc) store.activeId = store.docs[0].id;
            persist(); render();
          };
        });
        qa('[data-rdraft]').forEach((b) => {
          b.onclick = () => {
            const v = (store.drafts || []).find((x) => x.id === b.dataset.rdraft); if (!v) return;
            doc.html = v.html; drawerOpen = false; saveNow(true); render(); ctx.toast('Restored snapshot');
          };
        });
      }

      const ed = q('#wpEditor');
      ed.oninput = () => { schedDraft(); updateStats(); updateOutline(); };
      ed.onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(false); } };
      updateOutline();
      updateStats();
    };

    if (ctx.droppedFile) {
      const df = ctx.droppedFile, nm = df.name.toLowerCase();
      (async () => {
        try {
          let html = '';
          if (nm.endsWith('.docx')) html = await importDocxToHtml(await df.arrayBuffer());
          else if (nm.endsWith('.html') || nm.endsWith('.htm')) html = sanitizeRichHtml(await df.text());
          else html = (await df.text()).split(/\r?\n\r?\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
          const nd = { id: uid(), title: df.name.replace(/\.(docx|html?|txt|md)$/i, ''), html, header: '', footer: '', pageSize: 'A4', orient: 'portrait', margins: 'normal', watermark: '', updatedAt: Date.now(), savedAt: Date.now() };
          store.docs.unshift(nd); store.activeId = nd.id; persist(); render();
        } catch (err) { ctx.toast('Could not open file: ' + err.message); }
      })();
    }
    render();
  };

  window.ISK_OFFICE = { exportHtmlToDocx, importDocxToHtml, sanitizeRichHtml, htmlToMarkdown, htmlToRtf };
})();
