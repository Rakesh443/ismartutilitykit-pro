/* iSmartUtilityKit v3 — HTTP / REST / SOAP Request Studio (Postman / Hoppscotch / SoapUI inspired, 100% client-side) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  const STORE_COL = 'isk_api_collections_v1';
  const STORE_ENV = 'isk_api_envs_v1';
  const STORE_HIST = 'isk_api_history_v1';

  const SOAP11_NS = 'http://schemas.xmlsoap.org/soap/envelope/';
  const SOAP12_NS = 'http://www.w3.org/2003/05/soap-envelope';
  const FORBIDDEN_HEADERS = new Set(['host', 'content-length', 'connection', 'origin', 'referer', 'user-agent', 'accept-encoding', 'cookie', 'set-cookie']);

  const SAMPLE_WSDL = `<?xml version="1.0" encoding="utf-8"?>
<wsdl:definitions xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/"
                  xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/"
                  xmlns:tns="http://www.dataaccess.com/webservicesserver/"
                  targetNamespace="http://www.dataaccess.com/webservicesserver/">
  <wsdl:types>
    <s:schema xmlns:s="http://www.w3.org/2001/XMLSchema" targetNamespace="http://www.dataaccess.com/webservicesserver/">
      <s:element name="NumberToWords">
        <s:complexType><s:sequence><s:element name="ubiNum" type="s:unsignedLong"/></s:sequence></s:complexType>
      </s:element>
      <s:element name="CurrencyConvert">
        <s:complexType><s:sequence>
          <s:element name="amount" type="s:decimal"/>
          <s:element name="from" type="s:string"/>
          <s:element name="to" type="s:string"/>
        </s:sequence></s:complexType>
      </s:element>
      <s:element name="GetInvoiceStatus">
        <s:complexType><s:sequence><s:element name="invoiceNo" type="s:string"/></s:sequence></s:complexType>
      </s:element>
    </s:schema>
  </wsdl:types>
  <wsdl:portType name="UtilitySoapType">
    <wsdl:operation name="NumberToWords"/>
    <wsdl:operation name="CurrencyConvert"/>
    <wsdl:operation name="GetInvoiceStatus"/>
  </wsdl:portType>
  <wsdl:binding name="UtilitySoapBinding" type="tns:UtilitySoapType">
    <soap:binding transport="http://schemas.xmlsoap.org/soap/http"/>
    <wsdl:operation name="NumberToWords">
      <soap:operation soapAction="http://www.dataaccess.com/webservicesserver/NumberToWords" style="document"/>
    </wsdl:operation>
    <wsdl:operation name="CurrencyConvert">
      <soap:operation soapAction="http://www.dataaccess.com/webservicesserver/CurrencyConvert" style="document"/>
    </wsdl:operation>
    <wsdl:operation name="GetInvoiceStatus">
      <soap:operation soapAction="http://www.dataaccess.com/webservicesserver/GetInvoiceStatus" style="document"/>
    </wsdl:operation>
  </wsdl:binding>
  <wsdl:service name="UtilityService">
    <wsdl:port name="UtilitySoap" binding="tns:UtilitySoapBinding">
      <soap:address location="https://mock.ismartutilitykit.local/soap/UtilityService.wso"/>
    </wsdl:port>
  </wsdl:service>
</wsdl:definitions>`;

  const SOAP_SAMPLES = {
    words11: `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="${SOAP11_NS}">
  <soap:Body>
    <NumberToWords xmlns="http://www.dataaccess.com/webservicesserver/">
      <ubiNum>1234</ubiNum>
    </NumberToWords>
  </soap:Body>
</soap:Envelope>`,
    fx12: `<?xml version="1.0" encoding="utf-8"?>
<soap12:Envelope xmlns:soap12="${SOAP12_NS}">
  <soap12:Body>
    <CurrencyConvert xmlns="http://example.org/fx">
      <amount>100</amount>
      <from>USD</from>
      <to>INR</to>
    </CurrencyConvert>
  </soap12:Body>
</soap12:Envelope>`,
    echo11: `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="${SOAP11_NS}">
  <soap:Header>
    <RequestMeta xmlns="http://example.org/meta"><Client>iSmartUtilityKit</Client></RequestMeta>
  </soap:Header>
  <soap:Body>
    <EchoPing xmlns="http://example.org/echo">
      <message>Hello SOAP 1.1</message>
    </EchoPing>
  </soap:Body>
</soap:Envelope>`,
    fault11: `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="${SOAP11_NS}">
  <soap:Body>
    <TriggerFault xmlns="http://example.org/demo">
      <reason>Simulated business validation failure</reason>
    </TriggerFault>
  </soap:Body>
</soap:Envelope>`
  };

  function seedCollections() {
    return [
      {
        id: 'col_rest_users', folder: 'REST Starter', name: 'Get Users (Mock)',
        protocol: 'rest', method: 'GET', url: '{{baseUrl}}/api/users?role=engineering&page=1',
        soapAction: '',
        params: [
          { on: true, k: 'role', v: 'engineering', d: 'Filter team' },
          { on: true, k: 'page', v: '1', d: 'Page index' }
        ],
        auth: { type: 'none', token: '', user: '', pass: '', apiKeyName: 'X-API-Key', apiKeyVal: '{{apiKey}}', apiKeyIn: 'header' },
        headers: [{ on: true, k: 'Accept', v: 'application/json' }],
        bodyMode: 'none',
        bodyText: '',
        formRows: [],
        tests: [
          { on: true, source: 'status', path: '', op: 'equals', expected: '200' },
          { on: true, source: 'time_ms', path: '', op: 'lt', expected: '1000' },
          { on: true, source: 'jsonpath', path: '$.data[0].name', op: 'equals', expected: 'Asha' }
        ]
      },
      {
        id: 'col_rest_order', folder: 'REST Starter', name: 'Create Order (POST JSON)',
        protocol: 'rest', method: 'POST', url: '{{baseUrl}}/api/orders',
        soapAction: '',
        params: [],
        auth: { type: 'bearer', token: '{{token}}', user: '', pass: '', apiKeyName: 'X-API-Key', apiKeyVal: '{{apiKey}}', apiKeyIn: 'header' },
        headers: [
          { on: true, k: 'Content-Type', v: 'application/json' },
          { on: true, k: 'X-Request-Source', v: 'iSmartUtilityKit' }
        ],
        bodyMode: 'json',
        bodyText: JSON.stringify({
          customer: 'Karan Mehta',
          currency: 'INR',
          paymentMethod: 'UPI',
          items: [
            { sku: 'ISK-PRO', qty: 2, unitPrice: 1250 },
            { sku: 'ISK-SUP', qty: 1, unitPrice: 500 }
          ]
        }, null, 2),
        formRows: [],
        tests: [
          { on: true, source: 'status', path: '', op: 'equals', expected: '201' },
          { on: true, source: 'jsonpath', path: '$.status', op: 'equals', expected: 'created' },
          { on: true, source: 'jsonpath', path: '$.total', op: 'equals', expected: '3000' }
        ]
      },
      {
        id: 'col_soap11_words', folder: 'SOAP Starter', name: 'SOAP 1.1: NumberToWords',
        protocol: 'soap11', method: 'POST', url: '{{soapBaseUrl}}/webservicesserver/NumberConversion.wso',
        soapAction: 'http://www.dataaccess.com/webservicesserver/NumberToWords',
        params: [],
        auth: { type: 'none', token: '', user: '', pass: '', apiKeyName: 'X-API-Key', apiKeyVal: '', apiKeyIn: 'header' },
        headers: [{ on: true, k: 'Content-Type', v: 'text/xml; charset=utf-8' }],
        bodyMode: 'soap11',
        bodyText: SOAP_SAMPLES.words11,
        formRows: [],
        tests: [
          { on: true, source: 'status', path: '', op: 'equals', expected: '200' },
          { on: true, source: 'xml_tag', path: 'NumberToWordsResult', op: 'contains', expected: 'one thousand' },
          { on: true, source: 'header', path: 'content-type', op: 'contains', expected: 'text/xml' }
        ]
      },
      {
        id: 'col_soap12_fx', folder: 'SOAP Starter', name: 'SOAP 1.2: CurrencyConvert',
        protocol: 'soap12', method: 'POST', url: '{{soapBaseUrl}}/fx/CurrencyService',
        soapAction: 'http://example.org/fx/Convert',
        params: [],
        auth: { type: 'none', token: '', user: '', pass: '', apiKeyName: 'X-API-Key', apiKeyVal: '', apiKeyIn: 'header' },
        headers: [{ on: true, k: 'Content-Type', v: 'application/soap+xml; charset=utf-8' }],
        bodyMode: 'soap12',
        bodyText: SOAP_SAMPLES.fx12,
        formRows: [],
        tests: [
          { on: true, source: 'status', path: '', op: 'equals', expected: '200' },
          { on: true, source: 'xml_tag', path: 'Currency', op: 'equals', expected: 'INR' },
          { on: true, source: 'header', path: 'content-type', op: 'contains', expected: 'soap+xml' }
        ]
      }
    ];
  }

  function seedEnvs() {
    return [
      {
        id: 'env_mock', name: 'Local Mock',
        vars: [
          { k: 'baseUrl', v: 'https://mock.ismartutilitykit.local' },
          { k: 'soapBaseUrl', v: 'https://mock.ismartutilitykit.local/soap' },
          { k: 'token', v: 'demo-local-token-2026' },
          { k: 'apiKey', v: 'isk_demo_key_1234' }
        ]
      },
      {
        id: 'env_dev', name: 'Development',
        vars: [
          { k: 'baseUrl', v: 'https://jsonplaceholder.typicode.com' },
          { k: 'soapBaseUrl', v: 'https://www.dataaccess.com' },
          { k: 'token', v: 'dev-token-placeholder' },
          { k: 'apiKey', v: 'dev-key-placeholder' }
        ]
      },
      {
        id: 'env_prod', name: 'Production',
        vars: [
          { k: 'baseUrl', v: 'https://api.example.com' },
          { k: 'soapBaseUrl', v: 'https://soap.example.com' },
          { k: 'token', v: 'REPLACE_WITH_PROD_TOKEN' },
          { k: 'apiKey', v: 'REPLACE_WITH_PROD_KEY' }
        ]
      }
    ];
  }

  const readLS = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
  const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // UTF-8 safe Base64
  function b64Utf8(str) {
    try {
      const bytes = new TextEncoder().encode(String(str));
      let bin = '';
      for (const b of bytes) bin += String.fromCharCode(b);
      return btoa(bin);
    } catch { return btoa(unescape(encodeURIComponent(String(str)))); }
  }

  // {{var}} interpolation
  function interpolate(str, envMap) {
    return String(str ?? '').replace(/\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g, (m, key) => (envMap[key] !== undefined ? envMap[key] : m));
  }

  // Pretty-print XML safely without external deps
  function formatXml(xml) {
    const cleaned = String(xml || '').trim().replace(/>\s*</g, '><');
    if (!cleaned) return '';
    const parts = cleaned.replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n');
    let pad = 0;
    return parts.map((line) => {
      let indentDelta = 0;
      if (/^<\?/.test(line) || /^<!/.test(line)) indentDelta = 0;
      else if (/^<\/\s*[^>]+>/.test(line)) pad = Math.max(0, pad - 1);
      else if (/^<[^>]+[^/]>.*<\/[^>]+>$/.test(line)) indentDelta = 0;
      else if (/^<[^/!?][^>]*[^/]?>$/.test(line) && !/\/>$/.test(line)) indentDelta = 1;
      const out = '  '.repeat(pad) + line;
      pad += indentDelta;
      return out;
    }).join('\n');
  }

  function validateXml(xml) {
    const doc = new DOMParser().parseFromString(String(xml || ''), 'application/xml');
    const err = doc.querySelector('parsererror');
    if (err) return { ok: false, error: err.textContent.split('\n')[0].trim(), doc: null };
    return { ok: true, error: '', doc };
  }

  // Lightweight syntax highlighter (always escapes HTML first!)
  function highlightJson(str, esc) {
    return esc(str).replace(/(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;)(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g, (m, s, colon, bool) => {
      if (s) return colon ? `<span class="api-hl-key">${s}</span>${colon}` : `<span class="api-hl-str">${s}</span>`;
      if (bool) return `<span class="api-hl-bool">${m}</span>`;
      return `<span class="api-hl-num">${m}</span>`;
    });
  }

  function highlightXml(str, esc) {
    return esc(str).replace(/(&lt;\/?[A-Za-z0-9_:.-]+)((?:(?!&gt;).)*?)(\/?&gt;)/g, (m, open, attrs, close) => {
      const coloredAttrs = attrs.replace(/([A-Za-z0-9_:.-]+)=(&quot;.*?&quot;)/g, '<span class="api-hl-attr">$1</span>=<span class="api-hl-str">$2</span>');
      return `<span class="api-hl-tag">${open}</span>${coloredAttrs}<span class="api-hl-tag">${close}</span>`;
    });
  }

  // Minimal safe JSONPath evaluator (no eval / new Function)
  function evalJsonPath(root, expr) {
    let s = String(expr || '$').trim().replace(/^\$\.?/, '');
    if (!s) return root;
    const tokens = [];
    const re = /([A-Za-z0-9_$-]+)|\[(\d+|\*|'[^']*'|"[^"]*")\]/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      if (m[1] !== undefined) tokens.push(m[1]);
      else if (m[2] === '*') tokens.push('*');
      else if (/^\d+$/.test(m[2])) tokens.push(Number(m[2]));
      else tokens.push(m[2].slice(1, -1));
    }
    let cur = root;
    for (const tok of tokens) {
      if (cur === null || cur === undefined) return undefined;
      if (tok === '*') {
        if (Array.isArray(cur)) return cur;
        if (typeof cur === 'object') return Object.values(cur);
        return undefined;
      }
      cur = cur[tok];
    }
    return cur;
  }

  function findXmlTagValue(doc, tagName) {
    if (!doc || !tagName) return undefined;
    const target = tagName.trim().toLowerCase();
    const all = doc.getElementsByTagName('*');
    for (const el of all) {
      const ln = (el.localName || el.nodeName.split(':').pop() || '').toLowerCase();
      if (ln === target || el.nodeName.toLowerCase() === target) return (el.textContent || '').trim();
    }
    return undefined;
  }

  // Convert positive integer to English words for offline SOAP NumberToWords mock
  function intToWords(n) {
    const num = Math.floor(Math.abs(Number(n) || 0));
    if (num === 0) return 'zero';
    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const under1000 = (x) => {
      if (x === 0) return '';
      if (x < 20) return ones[x];
      if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
      return ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + under1000(x % 100) : '');
    };
    const scales = ['', 'thousand', 'million', 'billion'];
    let out = [], rem = num, i = 0;
    while (rem > 0 && i < scales.length) {
      const chunk = rem % 1000;
      if (chunk) out.unshift(under1000(chunk) + (scales[i] ? ' ' + scales[i] : ''));
      rem = Math.floor(rem / 1000);
      i++;
    }
    return out.join(' ').trim();
  }

  // Parse cURL string into request fields
  function parseCurl(raw) {
    const clean = String(raw || '').replace(/\\\r?\n/g, ' ').trim();
    const toks = clean.match(/(?:"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\S+)/g) || [];
    const unq = (s) => String(s || '').replace(/^['"]|['"]$/g, '').replace(/\\"/g, '"').replace(/\\'/g, "'");
    let method = 'GET', url = '', body = '', soapAction = '';
    const headers = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t === '-X' || t === '--request') method = unq(toks[++i]).toUpperCase();
      else if (t === '-H' || t === '--header') {
        const h = unq(toks[++i]);
        const idx = h.indexOf(':');
        if (idx > 0) {
          const k = h.slice(0, idx).trim(), v = h.slice(idx + 1).trim();
          if (k.toLowerCase() === 'soapaction') soapAction = v.replace(/^"|"$/g, '');
          headers.push({ on: true, k, v });
        }
      } else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') {
        body = unq(toks[++i]);
        if (method === 'GET') method = 'POST';
      } else if (t === '--url') url = unq(toks[++i]);
      else if (/^['"]?https?:\/\//i.test(t) || /^['"]?\{\{/.test(t)) url = unq(t);
    }
    const ct = (headers.find((h) => h.k.toLowerCase() === 'content-type')?.v || '').toLowerCase();
    let protocol = 'rest', bodyMode = 'none';
    if (ct.includes('soap+xml') || body.includes(SOAP12_NS)) { protocol = 'soap12'; bodyMode = 'soap12'; }
    else if (body.includes(SOAP11_NS) || soapAction) { protocol = 'soap11'; bodyMode = 'soap11'; }
    else if (ct.includes('json') || body.trim().startsWith('{') || body.trim().startsWith('[')) bodyMode = 'json';
    else if (ct.includes('x-www-form-urlencoded')) bodyMode = 'form';
    else if (body) bodyMode = 'raw';
    return { protocol, method, url, soapAction, headers, bodyMode, bodyText: body };
  }

  // Parse WSDL XML (SoapUI-style operation discovery)
  function parseWsdl(raw) {
    const chk = validateXml(raw);
    if (!chk.ok) return { ok: false, error: chk.error, ops: [] };
    const doc = chk.doc;
    const all = [...doc.getElementsByTagName('*')];
    const local = (el) => el.localName || el.nodeName.split(':').pop() || '';
    const isSoap12 = all.some((el) => (el.namespaceURI || '').includes('wsdl/soap12'));
    let endpoint = '';
    for (const el of all) {
      if (local(el) === 'address' && el.getAttribute('location')) {
        endpoint = el.getAttribute('location');
        break;
      }
    }
    const schemas = {};
    for (const el of all) {
      if (local(el) === 'element' && el.getAttribute('name')) {
        const ename = el.getAttribute('name');
        const fields = [...el.getElementsByTagName('*')].filter((c) => local(c) === 'element' && c.getAttribute('name'))
          .map((c) => ({ name: c.getAttribute('name'), type: (c.getAttribute('type') || 'string').split(':').pop() }));
        if (fields.length) schemas[ename] = fields;
      }
    }
    const actions = {};
    for (const el of all) {
      if (local(el) === 'operation' && el.getAttribute('name')) {
        const oname = el.getAttribute('name');
        const sop = [...el.children].find((c) => local(c) === 'operation');
        if (sop?.getAttribute('soapAction')) actions[oname] = sop.getAttribute('soapAction');
      }
    }
    const names = new Set();
    const ops = [];
    for (const el of all) {
      if (local(el) === 'operation' && el.getAttribute('name')) {
        const name = el.getAttribute('name');
        if (names.has(name)) continue;
        names.add(name);
        ops.push({ name, soapAction: actions[name] || '', fields: schemas[name] || [] });
      }
    }
    const defs = doc.documentElement;
    const tns = defs?.getAttribute('targetNamespace') || 'http://example.org/service';
    return { ok: true, protocol: isSoap12 ? 'soap12' : 'soap11', endpoint, tns, ops };
  }

  function buildSoapEnvelopeFromOp(op, protocol, tns) {
    const pfx = protocol === 'soap12' ? 'soap12' : 'soap';
    const ns = protocol === 'soap12' ? SOAP12_NS : SOAP11_NS;
    const fieldsXml = (op.fields?.length ? op.fields : [{ name: 'value', type: 'string' }])
      .map((f) => {
        const sample = /int|long|dec|num|float|double/i.test(f.type) ? '100' : (f.name.toLowerCase() === 'from' ? 'USD' : f.name.toLowerCase() === 'to' ? 'INR' : `sample_${f.name}`);
        return `      <${f.name}>${sample}</${f.name}>`;
      }).join('\n');
    return `<?xml version="1.0" encoding="utf-8"?>\n<${pfx}:Envelope xmlns:${pfx}="${ns}">\n  <${pfx}:Body>\n    <${op.name} xmlns="${tns}">\n${fieldsXml}\n    </${op.name}>\n  </${pfx}:Body>\n</${pfx}:Envelope>`;
  }

  // Sync URL query params <-> params array
  function parseQueryFromUrl(urlStr) {
    const qIdx = String(urlStr || '').indexOf('?');
    if (qIdx < 0) return [];
    const qs = urlStr.slice(qIdx + 1).split('#')[0];
    if (!qs) return [];
    return qs.split('&').filter(Boolean).map((pair) => {
      const eq = pair.indexOf('=');
      if (eq < 0) return { on: true, k: decodeURIComponent(pair), v: '', d: '' };
      return { on: true, k: decodeURIComponent(pair.slice(0, eq)), v: decodeURIComponent(pair.slice(eq + 1)), d: '' };
    });
  }

  function applyParamsToUrl(urlStr, params) {
    const base = String(urlStr || '').split('?')[0];
    const hash = String(urlStr || '').includes('#') ? '#' + String(urlStr).split('#').slice(1).join('#') : '';
    const active = params.filter((p) => p.on && String(p.k).trim());
    if (!active.length) return base + hash;
    const qs = active.map((p) => `${encodeURIComponent(p.k)}=${encodeURIComponent(p.v ?? '')}`).join('&');
    return `${base}?${qs}${hash}`;
  }

  // Code snippet generator (cURL, fetch, Axios, Python requests)
  function generateCode(lang, resolved) {
    const { method, url, headers, body } = resolved;
    const hEntries = Object.entries(headers);
    const hasBody = body && !['GET', 'HEAD'].includes(method);
    const escSh = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

    if (lang === 'curl') {
      const parts = [`curl -X ${method} ${escSh(url)}`];
      hEntries.forEach(([k, v]) => parts.push(`  -H ${escSh(`${k}: ${v}`)}`));
      if (hasBody) parts.push(`  -d ${escSh(body)}`);
      return parts.join(' \\\n');
    }
    if (lang === 'fetch') {
      const opts = [`  method: ${JSON.stringify(method)}`];
      if (hEntries.length) opts.push(`  headers: ${JSON.stringify(headers, null, 2).replace(/\n/g, '\n  ')}`);
      if (hasBody) opts.push(`  body: ${JSON.stringify(body)}`);
      return `const res = await fetch(${JSON.stringify(url)}, {\n${opts.join(',\n')}\n});\nconst text = await res.text();\nconsole.log(res.status, text);`;
    }
    if (lang === 'axios') {
      const isJson = (headers['Content-Type'] || headers['content-type'] || '').includes('json');
      let dataLine = JSON.stringify(body);
      if (hasBody && isJson) { try { dataLine = JSON.stringify(JSON.parse(body), null, 2).replace(/\n/g, '\n  '); } catch {} }
      const lines = [`  method: ${JSON.stringify(method.toLowerCase())}`, `  url: ${JSON.stringify(url)}`];
      if (hEntries.length) lines.push(`  headers: ${JSON.stringify(headers, null, 2).replace(/\n/g, '\n  ')}`);
      if (hasBody) lines.push(`  data: ${dataLine}`);
      return `const response = await axios({\n${lines.join(',\n')}\n});\nconsole.log(response.status, response.data);`;
    }
    // Python requests
    const args = [`    ${JSON.stringify(url)}`];
    if (hEntries.length) args.push(`    headers=${JSON.stringify(headers, null, 4).replace(/\n/g, '\n    ')}`);
    if (hasBody) args.push(`    data=${JSON.stringify(body)}`);
    return `import requests\n\nres = requests.${method.toLowerCase()}(\n${args.join(',\n')}\n)\nprint(res.status_code)\nprint(res.text)`;
  }

  // Local Mock / Echo Engine (REST + SOAP 1.1 / SOAP 1.2)
  async function runMockRequest(resolved, protocol, soapAction, esc) {
    const start = performance.now();
    await new Promise((r) => setTimeout(r, 45 + Math.floor(Math.random() * 55)));
    const elapsedMs = Math.round(performance.now() - start);
    const { method, url, headers, body } = resolved;

    if (protocol === 'soap11' || protocol === 'soap12') {
      const is12 = protocol === 'soap12';
      const ns = is12 ? SOAP12_NS : SOAP11_NS;
      const pfx = is12 ? 'soap12' : 'soap';
      const ct = is12 ? 'application/soap+xml; charset=utf-8' : 'text/xml; charset=utf-8';
      const chk = validateXml(body);

      const soapFault = (code, reason) => {
        const xml = is12
          ? `<?xml version="1.0" encoding="utf-8"?>\n<${pfx}:Envelope xmlns:${pfx}="${ns}">\n  <${pfx}:Body>\n    <${pfx}:Fault>\n      <${pfx}:Code><${pfx}:Value>${pfx}:${esc(code)}</${pfx}:Value></${pfx}:Code>\n      <${pfx}:Reason><${pfx}:Text xml:lang="en">${esc(reason)}</${pfx}:Text></${pfx}:Reason>\n    </${pfx}:Fault>\n  </${pfx}:Body>\n</${pfx}:Envelope>`
          : `<?xml version="1.0" encoding="utf-8"?>\n<${pfx}:Envelope xmlns:${pfx}="${ns}">\n  <${pfx}:Body>\n    <${pfx}:Fault>\n      <faultcode>${pfx}:${esc(code)}</faultcode>\n      <faultstring>${esc(reason)}</faultstring>\n    </${pfx}:Fault>\n  </${pfx}:Body>\n</${pfx}:Envelope>`;
        return { status: 500, statusText: 'SOAP Fault', headers: { 'content-type': ct, 'x-mock-engine': 'iSmartUtilityKit-SOAP' }, body: xml, elapsedMs, size: new Blob([xml]).size, mode: 'mock', protocol };
      };

      if (!chk.ok) return soapFault('Client', `Malformed XML Envelope: ${chk.error}`);
      const doc = chk.doc;
      const bodyEl = [...doc.getElementsByTagName('*')].find((e) => (e.localName || '').toLowerCase() === 'body');
      const opEl = bodyEl ? [...bodyEl.children][0] : doc.documentElement;
      const opName = (opEl?.localName || opEl?.nodeName || 'Operation').split(':').pop();
      const opNs = opEl?.namespaceURI || 'http://example.org/soap';

      if (/triggerfault|soapfault/i.test(opName)) {
        const reason = findXmlTagValue(doc, 'reason') || 'Simulated SOAP Fault from Local Mock Engine';
        return soapFault('Server', reason);
      }

      let innerXml = '';
      if (opName === 'NumberToWords') {
        const n = Number(findXmlTagValue(doc, 'ubiNum') || findXmlTagValue(doc, 'number') || '0');
        innerXml = `    <NumberToWordsResponse xmlns="${esc(opNs)}">\n      <NumberToWordsResult>${esc(intToWords(n))}</NumberToWordsResult>\n    </NumberToWordsResponse>`;
      } else if (opName === 'CurrencyConvert' || opName === 'Convert') {
        const rates = { USD: 1, INR: 84.5, EUR: 0.92, GBP: 0.79, JPY: 154.2 };
        const amt = Number(findXmlTagValue(doc, 'amount') || '1');
        const from = (findXmlTagValue(doc, 'from') || 'USD').toUpperCase();
        const to = (findXmlTagValue(doc, 'to') || 'INR').toUpperCase();
        const usd = amt / (rates[from] || 1);
        const converted = (usd * (rates[to] || 1)).toFixed(2);
        innerXml = `    <${esc(opName)}Response xmlns="${esc(opNs)}">\n      <Amount>${esc(converted)}</Amount>\n      <Currency>${esc(to)}</Currency>\n      <RateNote>Offline demo rate (${esc(from)} to ${esc(to)})</RateNote>\n    </${esc(opName)}Response>`;
      } else {
        const echoed = opEl ? [...opEl.children].map((c) => `      <${esc(c.localName || c.nodeName)}>${esc(c.textContent)}</${esc(c.localName || c.nodeName)}>`).join('\n') : '';
        innerXml = `    <${esc(opName)}Response xmlns="${esc(opNs)}">\n      <Status>OK</Status>\n      <SoapVersion>${is12 ? '1.2' : '1.1'}</SoapVersion>\n      <Action>${esc(soapAction || '(none)')}</Action>\n      <EchoedFields>\n${echoed || '        <note>No child elements</note>'}\n      </EchoedFields>\n    </${esc(opName)}Response>`;
      }

      const xml = `<?xml version="1.0" encoding="utf-8"?>\n<${pfx}:Envelope xmlns:${pfx}="${ns}">\n  <${pfx}:Body>\n${innerXml}\n  </${pfx}:Body>\n</${pfx}:Envelope>`;
      return { status: 200, statusText: 'OK', headers: { 'content-type': ct, 'x-mock-engine': 'iSmartUtilityKit-SOAP', 'x-soap-version': is12 ? '1.2' : '1.1' }, body: xml, elapsedMs, size: new Blob([xml]).size, mode: 'mock', protocol };
    }

    // REST mock engine
    let u;
    try { u = new URL(url.startsWith('http') ? url : 'https://mock.local/' + url.replace(/^\/+/, '')); }
    catch { u = new URL('https://mock.local/echo'); }
    const path = u.pathname.toLowerCase();
    const resHeaders = { 'content-type': 'application/json; charset=utf-8', 'x-mock-engine': 'iSmartUtilityKit-REST', 'x-request-method': method };

    const stMatch = path.match(/\/status\/(\d{3})/);
    if (stMatch) {
      const code = Number(stMatch[1]);
      const bodyStr = JSON.stringify({ mock: true, simulatedStatus: code, path: u.pathname }, null, 2);
      return { status: code, statusText: code >= 400 ? 'Simulated Error' : 'OK', headers: resHeaders, body: bodyStr, elapsedMs, size: new Blob([bodyStr]).size, mode: 'mock', protocol: 'rest' };
    }

    let parsedBody = null;
    if (body) { try { parsedBody = JSON.parse(body); } catch { parsedBody = body; } }

    let status = 200, statusText = 'OK', payload;
    if (path.includes('/api/users') && method === 'GET') {
      const allUsers = [
        { id: 1, name: 'Asha', role: 'engineering', city: 'Bengaluru', plan: 'pro' },
        { id: 2, name: 'Rohan', role: 'design', city: 'Mumbai', plan: 'team' },
        { id: 3, name: 'Maya', role: 'engineering', city: 'Pune', plan: 'enterprise' },
        { id: 4, name: 'Vikram', role: 'product', city: 'Delhi', plan: 'pro' }
      ];
      const roleFilter = (u.searchParams.get('role') || '').toLowerCase();
      const filtered = roleFilter ? allUsers.filter((x) => x.role === roleFilter) : allUsers;
      payload = { page: Number(u.searchParams.get('page') || 1), count: filtered.length, data: filtered };
    } else if (path.includes('/api/orders') && method === 'POST') {
      status = 201; statusText = 'Created';
      const items = Array.isArray(parsedBody?.items) ? parsedBody.items : [];
      const total = items.reduce((s, it) => s + (Number(it.qty || 1) * Number(it.unitPrice || 0)), 0);
      payload = {
        orderId: `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'created',
        currency: parsedBody?.currency || 'INR',
        customer: parsedBody?.customer || 'Walk-in Customer',
        total,
        receivedAuth: headers.Authorization ? 'Present (masked)' : 'None',
        items,
        createdAt: new Date().toISOString()
      };
    } else if (method === 'DELETE') {
      payload = { deleted: true, path: u.pathname, deletedAt: new Date().toISOString() };
    } else {
      if (method === 'POST') { status = 201; statusText = 'Created'; }
      const queryObj = {}; u.searchParams.forEach((v, k) => { queryObj[k] = v; });
      const safeHeaders = { ...headers };
      if (safeHeaders.Authorization) safeHeaders.Authorization = safeHeaders.Authorization.slice(0, 12) + '… (masked)';
      payload = {
        mock: true,
        note: 'Echoed locally by iSmartUtilityKit Mock Engine (no network request sent).',
        echo: { method, url, path: u.pathname, query: queryObj, headers: safeHeaders, body: parsedBody },
        timestamp: new Date().toISOString()
      };
    }
    const text = JSON.stringify(payload, null, 2);
    return { status, statusText, headers: resHeaders, body: text, elapsedMs, size: new Blob([text]).size, mode: 'mock', protocol: 'rest' };
  }

  // Safe assertion evaluator (zero eval / new Function)
  function evaluateTests(tests, res) {
    let jsonObj = null, xmlDoc = null;
    try { jsonObj = JSON.parse(res.body); } catch {}
    if (/<[^>]+>/.test(res.body || '')) { const x = validateXml(res.body); if (x.ok) xmlDoc = x.doc; }
    return (tests || []).filter((t) => t.on).map((t) => {
      let actual;
      if (t.source === 'status') actual = res.status;
      else if (t.source === 'time_ms') actual = res.elapsedMs;
      else if (t.source === 'header') {
        const key = String(t.path || '').toLowerCase();
        actual = Object.entries(res.headers || {}).find(([k]) => k.toLowerCase() === key)?.[1];
      } else if (t.source === 'body') actual = res.body;
      else if (t.source === 'jsonpath') actual = jsonObj !== null ? evalJsonPath(jsonObj, t.path) : undefined;
      else if (t.source === 'xml_tag') actual = findXmlTagValue(xmlDoc, t.path);

      const actStr = actual === undefined ? '' : (typeof actual === 'object' ? JSON.stringify(actual) : String(actual));
      const expStr = String(t.expected ?? '');
      let pass = false;
      switch (t.op) {
        case 'equals': pass = actStr.toLowerCase() === expStr.toLowerCase(); break;
        case 'not_equals': pass = actStr.toLowerCase() !== expStr.toLowerCase(); break;
        case 'contains': pass = actStr.toLowerCase().includes(expStr.toLowerCase()); break;
        case 'lt': pass = actual !== undefined && Number(actual) < Number(expStr); break;
        case 'gt': pass = actual !== undefined && Number(actual) > Number(expStr); break;
        case 'exists': pass = actual !== undefined && actStr !== ''; break;
        case 'regex':
          try { pass = new RegExp(expStr, 'i').test(actStr); } catch { pass = false; }
          break;
      }
      return { ...t, actual: actual === undefined ? '(missing)' : actStr.slice(0, 120), pass };
    });
  }

  // ==================== MAIN STUDIO ====================
  T['api-tester'] = (box, ctx) => {
    const esc = ctx.esc;
    let collections = readLS(STORE_COL, null);
    if (!Array.isArray(collections) || !collections.length) { collections = seedCollections(); writeLS(STORE_COL, collections); }
    let envs = readLS(STORE_ENV, null);
    if (!Array.isArray(envs) || !envs.length) { envs = seedEnvs(); writeLS(STORE_ENV, envs); }
    let history = readLS(STORE_HIST, []);

    let activeEnvId = envs[0]?.id || 'env_mock';
    let execMode = 'mock'; // 'mock' | 'live'
    let drawerOpen = true;
    let drawerTab = 'collections'; // 'collections' | 'envs' | 'history'
    let reqTab = 'params'; // 'params' | 'auth' | 'headers' | 'body' | 'tests' | 'options'
    let resTab = 'pretty'; // 'pretty' | 'raw' | 'headers' | 'tests' | 'code'
    let codeLang = 'curl';
    let resWrap = true;
    let resSearch = '';
    let timeoutMs = 15000;
    let credentials = 'omit';
    let redirectMode = 'follow';
    let lastRes = null;
    let lastTestResults = [];
    let lastResolved = null;
    let wsdlResult = null;
    let savePanelOpen = false;
    let curlPanelOpen = false;

    let req = clone(collections[0]);

    // Accept handoffs from other tools (e.g., cURL Converter, XML, URL)
    if (ctx.handoff?.curl) {
      const p = parseCurl(ctx.handoff.curl);
      req = { ...req, id: null, name: 'Imported cURL', ...p };
      if (p.protocol !== 'rest') reqTab = 'body';
    } else if (ctx.handoff?.url) {
      req.url = ctx.handoff.url;
      req.params = parseQueryFromUrl(req.url);
    } else if (ctx.handoff?.text && String(ctx.handoff.text).trim().startsWith('<')) {
      req.protocol = 'soap11'; req.method = 'POST'; req.bodyMode = 'soap11'; req.bodyText = ctx.handoff.text; reqTab = 'body';
    }

    const activeEnv = () => envs.find((e) => e.id === activeEnvId) || envs[0];
    const envMap = () => {
      const map = {};
      (activeEnv()?.vars || []).forEach((r) => { if (r.k?.trim()) map[r.k.trim()] = r.v ?? ''; });
      return map;
    };

    const methodBadgeClass = (m, proto) => {
      if (proto === 'soap11' || proto === 'soap12') return 'api-m-soap';
      if (m === 'GET' || m === 'HEAD') return 'api-m-get';
      if (m === 'POST') return 'api-m-post';
      if (m === 'PUT' || m === 'PATCH') return 'api-m-put';
      if (m === 'DELETE') return 'api-m-del';
      return 'api-m-opt';
    };

    function buildResolved() {
      const vars = envMap();
      let url = interpolate(req.url.trim(), vars);
      const headers = {};
      const skipped = [];

      // User headers
      (req.headers || []).filter((h) => h.on && String(h.k).trim()).forEach((h) => {
        const k = h.k.trim();
        if (FORBIDDEN_HEADERS.has(k.toLowerCase())) { skipped.push(k); return; }
        headers[k] = interpolate(h.v ?? '', vars);
      });

      // Auth
      const a = req.auth || { type: 'none' };
      if (a.type === 'bearer' && a.token) headers.Authorization = `Bearer ${interpolate(a.token, vars)}`;
      else if (a.type === 'basic' && (a.user || a.pass)) headers.Authorization = `Basic ${b64Utf8(`${interpolate(a.user, vars)}:${interpolate(a.pass, vars)}`)}`;
      else if (a.type === 'apikey' && a.apiKeyName && a.apiKeyVal) {
        const ak = interpolate(a.apiKeyName, vars), av = interpolate(a.apiKeyVal, vars);
        if (a.apiKeyIn === 'query') {
          url += (url.includes('?') ? '&' : '?') + `${encodeURIComponent(ak)}=${encodeURIComponent(av)}`;
        } else headers[ak] = av;
      }

      // Protocol-specific SOAP headers (1.1 uses SOAPAction header; 1.2 embeds action in Content-Type!)
      const action = interpolate(req.soapAction || '', vars).trim();
      if (req.protocol === 'soap11') {
        const hasCT = Object.keys(headers).some((k) => k.toLowerCase() === 'content-type');
        if (!hasCT) headers['Content-Type'] = 'text/xml; charset=utf-8';
        if (action) headers.SOAPAction = `"${action.replace(/^"|"$/g, '')}"`;
      } else if (req.protocol === 'soap12') {
        Object.keys(headers).forEach((k) => { if (k.toLowerCase() === 'soapaction') delete headers[k]; });
        const ctKey = Object.keys(headers).find((k) => k.toLowerCase() === 'content-type') || 'Content-Type';
        const base = (headers[ctKey] || 'application/soap+xml; charset=utf-8').split('; action=')[0];
        headers[ctKey] = action ? `${base}; action="${action.replace(/^"|"$/g, '')}"` : base;
      }

      // Body
      let body = '';
      if (!['GET', 'HEAD'].includes(req.method)) {
        if (req.bodyMode === 'form') {
          const sp = new URLSearchParams();
          (req.formRows || []).filter((r) => r.on && r.k?.trim()).forEach((r) => sp.append(r.k.trim(), interpolate(r.v ?? '', vars)));
          body = sp.toString();
          if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) headers['Content-Type'] = 'application/x-www-form-urlencoded';
        } else if (req.bodyMode !== 'none') {
          body = interpolate(req.bodyText || '', vars);
        }
      }
      return { method: req.method, url, headers, body, soapAction: action, skipped };
    }

    function setProtocol(proto) {
      req.protocol = proto;
      if (proto === 'soap11') {
        req.method = 'POST';
        req.bodyMode = 'soap11';
        req.headers = (req.headers || []).filter((h) => h.k.toLowerCase() !== 'content-type');
        req.headers.unshift({ on: true, k: 'Content-Type', v: 'text/xml; charset=utf-8' });
        if (!req.bodyText.includes('Envelope')) req.bodyText = SOAP_SAMPLES.words11;
        reqTab = 'body';
      } else if (proto === 'soap12') {
        req.method = 'POST';
        req.bodyMode = 'soap12';
        req.headers = (req.headers || []).filter((h) => h.k.toLowerCase() !== 'content-type' && h.k.toLowerCase() !== 'soapaction');
        req.headers.unshift({ on: true, k: 'Content-Type', v: 'application/soap+xml; charset=utf-8' });
        if (!req.bodyText.includes(SOAP12_NS)) req.bodyText = SOAP_SAMPLES.fx12;
        reqTab = 'body';
      } else {
        if (req.bodyMode === 'soap11' || req.bodyMode === 'soap12') req.bodyMode = 'json';
        req.headers = (req.headers || []).filter((h) => h.k.toLowerCase() !== 'soapaction').map((h) => (
          h.k.toLowerCase() === 'content-type' && /xml|soap/i.test(h.v) ? { ...h, v: 'application/json' } : h
        ));
      }
      render();
    }

    async function sendRequest() {
      const resolved = buildResolved();
      if (!resolved.url) return ctx.toast('Enter a request URL first');
      lastResolved = resolved;
      const sendBtn = box.querySelector('#apiSendBtn');
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; }

      try {
        if (execMode === 'mock') {
          lastRes = await runMockRequest(resolved, req.protocol, resolved.soapAction, esc);
        } else {
          const ctrl = new AbortController();
          const tmr = setTimeout(() => ctrl.abort(), Math.max(1000, Number(timeoutMs) || 15000));
          const start = performance.now();
          try {
            const fetchOpts = { method: resolved.method, headers: resolved.headers, credentials, redirect: redirectMode, signal: ctrl.signal };
            if (!['GET', 'HEAD'].includes(resolved.method) && resolved.body) fetchOpts.body = resolved.body;
            const res = await fetch(resolved.url, fetchOpts);
            const text = await res.text();
            const hdrs = {}; res.headers.forEach((v, k) => { hdrs[k] = v; });
            lastRes = {
              status: res.status, statusText: res.statusText || '',
              headers: hdrs, body: text, elapsedMs: Math.round(performance.now() - start),
              size: new Blob([text]).size, mode: 'live', protocol: req.protocol, skipped: resolved.skipped
            };
          } catch (err) {
            const aborted = err?.name === 'AbortError';
            lastRes = {
              status: 0, statusText: aborted ? 'Timeout' : 'Network / CORS Error',
              headers: {}, body: '', elapsedMs: Math.round(performance.now() - start), size: 0,
              mode: 'live', error: aborted ? `Request timed out after ${timeoutMs} ms.` : (err?.message || 'Failed to fetch'),
              corsHint: !aborted, protocol: req.protocol
            };
          } finally { clearTimeout(tmr); }
        }

        lastTestResults = lastRes.status > 0 ? evaluateTests(req.tests, lastRes) : [];
        history = [{ ts: Date.now(), status: lastRes.status, elapsedMs: lastRes.elapsedMs, mode: lastRes.mode, req: clone(req) }, ...history].slice(0, 30);
        writeLS(STORE_HIST, history);
        if (lastRes.error) resTab = 'pretty';
        else if (resTab === 'code') resTab = 'pretty';
        ctx.toast(lastRes.error ? `Live request blocked (${lastRes.statusText})` : `${lastRes.status} ${lastRes.statusText} · ${lastRes.elapsedMs} ms`);
      } finally {
        render();
      }
    }

    function renderDrawer() {
      if (!drawerOpen) return '';
      let content = '';
      if (drawerTab === 'collections') {
        const folders = {};
        collections.forEach((c) => { const f = c.folder || 'General'; (folders[f] = folders[f] || []).push(c); });
        content = `
          <div class="toolbar" style="justify-content:space-between;gap:4px">
            <button type="button" class="btn btn-sm btn-yellow" id="apiNewReqBtn">+ New</button>
            <div style="display:flex;gap:4px">
              <button type="button" class="btn btn-sm" id="apiExpColBtn" title="Export collections JSON">Export</button>
              <label class="btn btn-sm" title="Import collections JSON">Import<input type="file" accept=".json,application/json" id="apiImpColInp" class="sr-only"></label>
            </div>
          </div>
          <div class="api-col-list">
            ${Object.entries(folders).map(([folder, items]) => `
              <div class="api-folder-lbl">${esc(folder)}</div>
              ${items.map((c) => `
                <div class="api-col-item${req.id === c.id ? ' active' : ''}" data-load-col="${esc(c.id)}">
                  <span class="api-m-badge ${methodBadgeClass(c.method, c.protocol)}">${c.protocol !== 'rest' ? 'SOAP' : esc(c.method.slice(0, 4))}</span>
                  <span class="api-col-name">${esc(c.name)}</span>
                  <button type="button" class="api-x-btn" data-del-col="${esc(c.id)}" title="Delete">×</button>
                </div>
              `).join('')}
            `).join('') || '<div class="small muted">No saved requests yet.</div>'}
          </div>`;
      } else if (drawerTab === 'envs') {
        const env = activeEnv();
        content = `
          <div class="toolbar" style="gap:4px">
            <select class="select" id="apiEnvEditSel" style="flex:1;padding:4px 8px;font-size:12px">
              ${envs.map((e) => `<option value="${esc(e.id)}"${e.id === env.id ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-sm" id="apiAddEnvVarBtn">+ Var</button>
          </div>
          <div class="small muted" style="font-size:11px">Use <code>{{name}}</code> in URL, headers, auth, SOAPAction, or body.</div>
          <div class="api-kv-mini">
            ${(env.vars || []).map((v, i) => `
              <div class="api-kv-mini-row">
                <input class="input mono" data-ek="${i}" value="${esc(v.k)}" placeholder="var">
                <input class="input mono" data-ev="${i}" value="${esc(v.v)}" placeholder="value">
                <button type="button" class="api-x-btn" data-edel="${i}">×</button>
              </div>
            `).join('')}
          </div>`;
      } else {
        content = `
          <div class="toolbar" style="justify-content:space-between">
            <span class="small muted">${history.length} recent</span>
            <button type="button" class="btn btn-sm btn-danger" id="apiClrHistBtn"${!history.length ? ' disabled' : ''}>Clear</button>
          </div>
          <div class="api-col-list">
            ${history.map((h, i) => `
              <div class="api-col-item" data-load-hist="${i}">
                <span class="api-m-badge ${methodBadgeClass(h.req.method, h.req.protocol)}">${h.req.protocol !== 'rest' ? 'SOAP' : esc(h.req.method.slice(0, 4))}</span>
                <span class="api-col-name" title="${esc(h.req.url)}">${esc(h.req.name || h.req.url.replace(/^https?:\/\/[^/]+/, ''))}</span>
                <small class="mono ${h.status >= 200 && h.status < 300 ? 'api-st-ok' : 'api-st-err'}">${h.status || 'ERR'}</small>
              </div>
            `).join('') || '<div class="small muted">Send a request to record history locally.</div>'}
          </div>`;
      }

      return `<aside class="api-drawer">
        <div class="tabs api-drawer-tabs">
          <button type="button" class="tab-btn${drawerTab === 'collections' ? ' active' : ''}" data-dtab="collections">Collections</button>
          <button type="button" class="tab-btn${drawerTab === 'envs' ? ' active' : ''}" data-dtab="envs">Envs</button>
          <button type="button" class="tab-btn${drawerTab === 'history' ? ' active' : ''}" data-dtab="history">History</button>
        </div>
        <div class="api-drawer-body">${content}</div>
      </aside>`;
    }

    function renderReqTabBody() {
      if (reqTab === 'params') {
        return `
          ${(req.params || []).length ? '<div class="api-kv-head"><span></span><span>Key</span><span>Value</span><span>Description</span><span></span></div>' : ''}
          ${(req.params || []).map((p, i) => `
            <div class="api-kv-row">
              <input type="checkbox" data-pon="${i}"${p.on ? ' checked' : ''}>
              <input class="input mono" data-pk="${i}" value="${esc(p.k)}" placeholder="param">
              <input class="input mono" data-pv="${i}" value="${esc(p.v)}" placeholder="value">
              <input class="input" data-pd="${i}" value="${esc(p.d || '')}" placeholder="note">
              <button type="button" class="api-x-btn" data-pdel="${i}">×</button>
            </div>
          `).join('')}
          <div class="toolbar"><button type="button" class="btn btn-sm" id="apiAddParamBtn">+ Add Query Param</button><span class="small muted">Synced 2-way with URL query string.</span></div>`;
      }
      if (reqTab === 'auth') {
        const a = req.auth || { type: 'none' };
        return `
          <div class="toolbar">
            <label class="small" style="font-weight:700">Auth Type</label>
            <select class="select" id="apiAuthType" style="width:auto">
              <option value="none"${a.type === 'none' ? ' selected' : ''}>No Auth</option>
              <option value="bearer"${a.type === 'bearer' ? ' selected' : ''}>Bearer Token</option>
              <option value="basic"${a.type === 'basic' ? ' selected' : ''}>Basic Auth</option>
              <option value="apikey"${a.type === 'apikey' ? ' selected' : ''}>API Key</option>
            </select>
          </div>
          ${a.type === 'bearer' ? `<div class="field-group"><label>Bearer Token (supports {{token}})</label><input class="input mono" id="apiAuthTok" value="${esc(a.token || '')}" placeholder="eyJhbGci… or {{token}}"></div>` : ''}
          ${a.type === 'basic' ? `<div class="studio-grid-2">
            <div class="field-group"><label>Username</label><input class="input mono" id="apiAuthUser" value="${esc(a.user || '')}"></div>
            <div class="field-group"><label>Password</label><input class="input mono" type="password" id="apiAuthPass" value="${esc(a.pass || '')}"></div>
          </div>` : ''}
          ${a.type === 'apikey' ? `<div class="studio-grid-3">
            <div class="field-group"><label>Key Name</label><input class="input mono" id="apiAkName" value="${esc(a.apiKeyName || 'X-API-Key')}"></div>
            <div class="field-group"><label>Value</label><input class="input mono" id="apiAkVal" value="${esc(a.apiKeyVal || '')}"></div>
            <div class="field-group"><label>Add To</label><select class="select" id="apiAkIn"><option value="header"${a.apiKeyIn !== 'query' ? ' selected' : ''}>Header</option><option value="query"${a.apiKeyIn === 'query' ? ' selected' : ''}>Query Param</option></select></div>
          </div>` : ''}
          ${a.type === 'none' ? '<div class="small muted">No Authorization header will be added automatically.</div>' : ''}`;
      }
      if (reqTab === 'headers') {
        const resPrev = buildResolved();
        return `
          <div class="chip-row" style="gap:5px">
            <span class="small muted" style="align-self:center">Presets:</span>
            ${[['Accept', 'application/json'], ['Content-Type', 'application/json'], ['Content-Type', 'text/xml; charset=utf-8'], ['Content-Type', 'application/soap+xml; charset=utf-8'], ['Cache-Control', 'no-cache']]
              .map(([k, v]) => `<button type="button" class="api-preset-chip" data-hpre-k="${esc(k)}" data-hpre-v="${esc(v)}">+ ${esc(k)}: ${esc(v.split(';')[0])}</button>`).join('')}
          </div>
          <div class="api-kv-head api-kv-3"><span></span><span>Header</span><span>Value</span><span></span></div>
          ${(req.headers || []).map((h, i) => `
            <div class="api-kv-row api-kv-3">
              <input type="checkbox" data-hon="${i}"${h.on ? ' checked' : ''}>
              <input class="input mono" data-hk="${i}" value="${esc(h.k)}" placeholder="Header-Name">
              <input class="input mono" data-hv="${i}" value="${esc(h.v)}" placeholder="value">
              <button type="button" class="api-x-btn" data-hdel="${i}">×</button>
            </div>
          `).join('')}
          <div class="toolbar"><button type="button" class="btn btn-sm" id="apiAddHdrBtn">+ Add Header</button></div>
          <div class="api-auto-hdrs"><strong>Computed outgoing headers:</strong> ${Object.entries(resPrev.headers).map(([k, v]) => `<code>${esc(k)}: ${esc(v)}</code>`).join(' · ') || '<span class="muted">none</span>'}
          ${resPrev.skipped.length ? `<div class="small" style="color:#d97706;margin-top:4px">Browser-restricted headers skipped in fetch(): ${esc(resPrev.skipped.join(', '))}</div>` : ''}</div>`;
      }
      if (reqTab === 'body') {
        const bm = req.bodyMode || 'none';
        let statusHint = '';
        if (bm === 'json' && req.bodyText.trim()) {
          try { JSON.parse(req.bodyText); statusHint = '<span class="badge-pill badge-mint">Valid JSON</span>'; }
          catch (e) { statusHint = `<span class="badge-pill badge-coral">JSON Error: ${esc(e.message.slice(0, 48))}</span>`; }
        } else if ((bm === 'soap11' || bm === 'soap12') && req.bodyText.trim()) {
          const x = validateXml(req.bodyText);
          statusHint = x.ok ? '<span class="badge-pill badge-mint">Valid XML</span>' : `<span class="badge-pill badge-coral">XML Error: ${esc(x.error.slice(0, 48))}</span>`;
        }
        return `
          <div class="toolbar" style="justify-content:space-between">
            <div class="toolbar" style="gap:6px">
              ${[['none', 'None'], ['json', 'JSON'], ['soap11', 'SOAP 1.1'], ['soap12', 'SOAP 1.2'], ['form', 'Form'], ['raw', 'Raw'], ['wsdl', 'WSDL Parser']]
                .map(([id, lbl]) => `<button type="button" class="api-preset-chip${bm === id ? ' active' : ''}" data-bm="${id}">${lbl}</button>`).join('')}
            </div>
            ${statusHint}
          </div>
          ${bm === 'none' ? '<div class="small muted">This request sends no body.</div>' : ''}
          ${bm === 'json' ? `
            <div class="toolbar">
              <button type="button" class="btn btn-sm" id="apiJsonFmtBtn">Beautify</button>
              <button type="button" class="btn btn-sm" id="apiJsonMinBtn">Minify</button>
              <button type="button" class="btn btn-sm" id="apiJsonSampleBtn">Sample JSON</button>
            </div>
            <textarea class="textarea mono" id="apiBodyTa" rows="9" placeholder='{"hello": "world"}'>${esc(req.bodyText)}</textarea>` : ''}
          ${bm === 'soap11' || bm === 'soap12' ? `
            <div class="toolbar">
              <button type="button" class="btn btn-sm" id="apiXmlFmtBtn">Format XML</button>
              <button type="button" class="btn btn-sm" data-soap-tpl="words11">NumberToWords (1.1)</button>
              <button type="button" class="btn btn-sm" data-soap-tpl="fx12">CurrencyConvert (1.2)</button>
              <button type="button" class="btn btn-sm" data-soap-tpl="echo11">EchoPing + Header</button>
              <button type="button" class="btn btn-sm" data-soap-tpl="fault11">SOAP Fault Demo</button>
            </div>
            <textarea class="textarea mono" id="apiBodyTa" rows="10" placeholder="<?xml version=&quot;1.0&quot;?>…">${esc(req.bodyText)}</textarea>` : ''}
          ${bm === 'raw' ? `<textarea class="textarea mono" id="apiBodyTa" rows="9" placeholder="Plain text, CSV, GraphQL query…">${esc(req.bodyText)}</textarea>` : ''}
          ${bm === 'form' ? `
            ${(req.formRows || []).map((r, i) => `
              <div class="api-kv-row api-kv-3">
                <input type="checkbox" data-fon="${i}"${r.on ? ' checked' : ''}>
                <input class="input mono" data-fk="${i}" value="${esc(r.k)}" placeholder="field">
                <input class="input mono" data-fv="${i}" value="${esc(r.v)}" placeholder="value">
                <button type="button" class="api-x-btn" data-fdel="${i}">×</button>
              </div>
            `).join('')}
            <button type="button" class="btn btn-sm" id="apiAddFormBtn">+ Add Form Field</button>` : ''}
          ${bm === 'wsdl' ? `
            <div class="toolbar">
              <button type="button" class="btn btn-sm btn-yellow" id="apiWsdlSampleBtn">Load Sample WSDL</button>
              <button type="button" class="btn btn-sm btn-dark" id="apiWsdlParseBtn">Parse WSDL</button>
              <span class="small muted">SoapUI-style offline WSDL parser using DOMParser.</span>
            </div>
            <textarea class="textarea mono" id="apiWsdlTa" rows="7" placeholder="Paste WSDL XML definition here…">${esc(wsdlResult?.raw || '')}</textarea>
            ${wsdlResult && wsdlResult.ok ? `<div class="api-wsdl-out">
              <div class="small"><strong>Detected:</strong> ${esc(wsdlResult.protocol.toUpperCase())} · Endpoint: <code>${esc(wsdlResult.endpoint || '(not found)')}</code> · ${wsdlResult.ops.length} operation(s)</div>
              <div class="api-wsdl-ops">${wsdlResult.ops.map((op, i) => `
                <div class="ws-row" style="justify-content:space-between">
                  <div><strong>${esc(op.name)}</strong><div class="small muted mono">${esc(op.soapAction || 'no soapAction')} · fields: ${op.fields.map((f) => esc(f.name)).join(', ') || 'generic'}</div></div>
                  <button type="button" class="btn btn-sm btn-accent" data-wsdl-op="${i}">Generate SOAP Request</button>
                </div>`).join('')}
              </div>
            </div>` : (wsdlResult && !wsdlResult.ok ? `<div class="badge-pill badge-coral">WSDL Parse Error: ${esc(wsdlResult.error)}</div>` : '')}` : ''}`;
      }
      if (reqTab === 'tests') {
        return `
          <div class="small muted">Safe structured assertions (no dynamic scripts executed). Evaluated automatically on every response.</div>
          <div class="chip-row" style="gap:5px">
            <button type="button" class="api-preset-chip" data-tpre="status">+ Status == 200</button>
            <button type="button" class="api-preset-chip" data-tpre="time">+ Time &lt; 500ms</button>
            <button type="button" class="api-preset-chip" data-tpre="json">+ JSON $.data exists</button>
            <button type="button" class="api-preset-chip" data-tpre="xml">+ XML Tag contains</button>
          </div>
          ${(req.tests || []).map((t, i) => `
            <div class="api-test-row">
              <input type="checkbox" data-ton="${i}"${t.on ? ' checked' : ''}>
              <select class="select" data-tsrc="${i}">
                ${[['status', 'Status Code'], ['time_ms', 'Time (ms)'], ['header', 'Header'], ['body', 'Raw Body'], ['jsonpath', 'JSONPath'], ['xml_tag', 'XML Tag']]
                  .map(([v, l]) => `<option value="${v}"${t.source === v ? ' selected' : ''}>${l}</option>`).join('')}
              </select>
              <input class="input mono" data-tpath="${i}" value="${esc(t.path || '')}" placeholder="$.data[0].id / tag / header">
              <select class="select" data-top="${i}">
                ${[['equals', '=='], ['not_equals', '!='], ['contains', 'contains'], ['lt', '<'], ['gt', '>'], ['exists', 'exists'], ['regex', 'regex']]
                  .map(([v, l]) => `<option value="${v}"${t.op === v ? ' selected' : ''}>${l}</option>`).join('')}
              </select>
              <input class="input mono" data-texp="${i}" value="${esc(t.expected ?? '')}" placeholder="expected">
              <button type="button" class="api-x-btn" data-tdel="${i}">×</button>
            </div>
          `).join('')}
          <button type="button" class="btn btn-sm" id="apiAddTestBtn">+ Add Assertion</button>`;
      }
      // options
      return `
        <div class="studio-grid-3">
          <div class="field-group"><label>Execution Mode</label>
            <select class="select" id="apiOptMode">
              <option value="mock"${execMode === 'mock' ? ' selected' : ''}>Local Mock / Echo (offline)</option>
              <option value="live"${execMode === 'live' ? ' selected' : ''}>Live browser fetch()</option>
            </select>
          </div>
          <div class="field-group"><label>Timeout (ms)</label><input class="input mono" type="number" min="1000" max="120000" id="apiOptTimeout" value="${timeoutMs}"></div>
          <div class="field-group"><label>Credentials (Live)</label>
            <select class="select" id="apiOptCred">
              <option value="omit"${credentials === 'omit' ? ' selected' : ''}>omit</option>
              <option value="same-origin"${credentials === 'same-origin' ? ' selected' : ''}>same-origin</option>
              <option value="include"${credentials === 'include' ? ' selected' : ''}>include (cookies)</option>
            </select>
          </div>
        </div>
        <div class="api-auto-hdrs">
          <strong>Honest Browser Limits:</strong> Direct <code>fetch()</code> calls work for APIs that send permissive CORS headers (e.g., <code>Access-Control-Allow-Origin: *</code>) and match protocol (<code>https://</code>). If a server blocks browser CORS or you are offline, switch to <strong>Local Mock / Echo</strong> or copy the generated <strong>cURL / fetch / Axios / Python</strong> snippet in the Response → Code tab.
        </div>`;
    }

    function renderResponsePane() {
      const codePreview = generateCode(codeLang, lastResolved || buildResolved());
      if (!lastRes) {
        return `<div class="api-res-pane">
          <div class="api-res-head">
            <strong>Response</strong>
            <div class="tabs">
              <button type="button" class="tab-btn active" data-rtab="code">Code Snippet</button>
            </div>
          </div>
          <div class="toolbar">
            ${[['curl', 'cURL'], ['fetch', 'fetch()'], ['axios', 'Axios'], ['python', 'Python requests']].map(([k, l]) => `<button type="button" class="api-preset-chip${codeLang === k ? ' active' : ''}" data-clang="${k}">${l}</button>`).join('')}
            <button type="button" class="btn btn-sm" id="apiCopyCodeBtn" style="margin-left:auto">Copy Code</button>
          </div>
          <pre class="code-out api-code-box">${esc(codePreview)}</pre>
          <div class="small muted">Press <strong>Send</strong> (or <kbd class="kbd">Ctrl</kbd> <kbd class="kbd">Enter</kbd>) to run against <strong>${execMode === 'mock' ? 'Local Mock / Echo' : 'Live fetch()'}</strong>.</div>
        </div>`;
      }

      const stClass = lastRes.status >= 200 && lastRes.status < 300 ? 'badge-mint' : lastRes.status >= 300 && lastRes.status < 400 ? 'badge-yellow' : 'badge-coral';
      const passedCount = lastTestResults.filter((t) => t.pass).length;
      const isJsonBody = (() => { try { JSON.parse(lastRes.body); return true; } catch { return false; } })();
      const isXmlBody = !isJsonBody && /^\s*</.test(lastRes.body || '');

      let bodyView = '';
      if (lastRes.error && resTab !== 'code') {
        bodyView = `<div class="api-cors-box">
          <strong>${esc(lastRes.statusText)}</strong>
          <p>${esc(lastRes.error)}</p>
          ${lastRes.corsHint ? `<p class="small">Why this happens: browsers enforce CORS (<code>Access-Control-Allow-Origin</code>) and mixed-content rules (no <code>http://</code> from <code>https://</code>). This offline suite intentionally has no proxy server.</p>` : ''}
          <div class="toolbar">
            <button type="button" class="btn btn-sm btn-yellow" id="apiSwitchMockBtn">Run in Local Mock / Echo</button>
            <button type="button" class="btn btn-sm" id="apiErrCopyCurlBtn">Copy cURL</button>
            <button type="button" class="btn btn-sm" id="apiErrShowCodeBtn">View Code Tab</button>
          </div>
        </div>`;
      } else if (resTab === 'pretty') {
        let formatted = lastRes.body;
        let html = '';
        if (isJsonBody) {
          formatted = JSON.stringify(JSON.parse(lastRes.body), null, 2);
          html = highlightJson(formatted, esc);
        } else if (isXmlBody) {
          formatted = formatXml(lastRes.body);
          html = highlightXml(formatted, esc);
        } else html = esc(formatted);

        if (resSearch.trim()) {
          const rx = new RegExp(resSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          html = esc(formatted).replace(rx, (m) => `<mark class="api-search-hl">${m}</mark>`);
        }
        bodyView = `<div class="toolbar" style="justify-content:space-between">
          <div style="display:flex;gap:6px;align-items:center">
            <input class="input" id="apiResSearch" value="${esc(resSearch)}" placeholder="Search response…" style="width:180px;padding:4px 8px;font-size:12px">
            <label class="check-row small"><input type="checkbox" id="apiResWrap"${resWrap ? ' checked' : ''}>Wrap</label>
          </div>
          <div class="toolbar" style="gap:4px">
            ${isJsonBody ? '<button type="button" class="btn btn-sm" data-send="json-formatter">→ JSON Studio</button><button type="button" class="btn btn-sm" data-send="json-path">→ JSON Path</button>' : ''}
            ${isXmlBody ? '<button type="button" class="btn btn-sm" data-send="xml-json">→ XML ⇄ JSON</button>' : ''}
            <button type="button" class="btn btn-sm" data-send="diff-checker">→ Diff</button>
          </div>
        </div>
        <pre class="code-out api-code-box${resWrap ? '' : ' api-nowrap'}">${html || '<span class="muted">(empty body)</span>'}</pre>`;
      } else if (resTab === 'raw') {
        bodyView = `<pre class="code-out api-code-box${resWrap ? '' : ' api-nowrap'}">${esc(lastRes.body || '(empty body)')}</pre>`;
      } else if (resTab === 'headers') {
        const hdrEntries = Object.entries(lastRes.headers || {});
        bodyView = hdrEntries.length
          ? `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Header</th><th>Value</th></tr></thead><tbody>${hdrEntries.map(([k, v]) => `<tr><td class="mono"><strong>${esc(k)}</strong></td><td class="mono">${esc(v)}</td></tr>`).join('')}</tbody></table></div>`
          : '<div class="small muted">No response headers exposed.</div>';
      } else if (resTab === 'tests') {
        bodyView = lastTestResults.length
          ? `<div class="ws-list">${lastTestResults.map((t) => `<div class="ws-row"><span class="badge-pill ${t.pass ? 'badge-mint' : 'badge-coral'}">${t.pass ? 'PASS' : 'FAIL'}</span><strong class="mono">${esc(t.source)}${t.path ? ' ' + esc(t.path) : ''} ${esc(t.op)} ${esc(t.expected)}</strong><span class="small muted mono" style="margin-left:auto">actual: ${esc(t.actual)}</span></div>`).join('')}</div>`
          : '<div class="small muted">No enabled assertions. Add rules under Request → Tests.</div>';
      } else {
        bodyView = `<div class="toolbar">
          ${[['curl', 'cURL'], ['fetch', 'fetch()'], ['axios', 'Axios'], ['python', 'Python requests']].map(([k, l]) => `<button type="button" class="api-preset-chip${codeLang === k ? ' active' : ''}" data-clang="${k}">${l}</button>`).join('')}
          <button type="button" class="btn btn-sm" id="apiCopyCodeBtn" style="margin-left:auto">Copy Code</button>
          <button type="button" class="btn btn-sm" id="apiOpenCurlToolBtn">→ cURL Converter</button>
        </div>
        <pre class="code-out api-code-box">${esc(codePreview)}</pre>`;
      }

      return `<div class="api-res-pane">
        <div class="api-res-head">
          <div class="toolbar" style="gap:6px">
            <strong>Response</strong>
            <span class="badge-pill ${stClass}">${lastRes.status || 'ERR'} ${esc(lastRes.statusText)}</span>
            <span class="badge-pill">${lastRes.elapsedMs} ms</span>
            <span class="badge-pill">${ctx.fmtBytes(lastRes.size || 0)}</span>
            <span class="badge-pill">${lastRes.mode === 'mock' ? 'Mock Echo' : 'Live'}</span>
            ${lastTestResults.length ? `<span class="badge-pill ${passedCount === lastTestResults.length ? 'badge-mint' : 'badge-coral'}">${passedCount}/${lastTestResults.length} Tests</span>` : ''}
          </div>
          <div class="toolbar" style="gap:4px">
            <button type="button" class="btn btn-sm" id="apiCopyResBtn"${!lastRes.body ? ' disabled' : ''}>Copy</button>
            <button type="button" class="btn btn-sm" id="apiDlResBtn"${!lastRes.body ? ' disabled' : ''}>Download</button>
          </div>
        </div>
        <div class="tabs">
          ${[['pretty', 'Pretty'], ['raw', 'Raw'], ['headers', `Headers (${Object.keys(lastRes.headers || {}).length})`], ['tests', `Tests (${passedCount}/${lastTestResults.length})`], ['code', 'Code']]
            .map(([id, lbl]) => `<button type="button" class="tab-btn${resTab === id ? ' active' : ''}" data-rtab="${id}">${lbl}</button>`).join('')}
        </div>
        ${bodyView}
      </div>`;
    }

    function render() {
      const vars = envMap();
      const resolvedUrl = interpolate(req.url, vars);
      const hasVars = /\{\{/.test(req.url || '');
      const paramCount = (req.params || []).filter((p) => p.on && p.k?.trim()).length;
      const hdrCount = (req.headers || []).filter((h) => h.on && h.k?.trim()).length;
      const testCount = (req.tests || []).filter((t) => t.on).length;

      box.innerHTML = `<div class="studio-card api-studio">
        <div class="api-topbar">
          <div class="toolbar" style="gap:6px">
            <button type="button" class="btn btn-sm" id="apiToggleDrawer">${drawerOpen ? '◧ Hide' : '◧ Sidebar'}</button>
            <div class="tabs api-proto-tabs">
              ${[['rest', 'REST / HTTP'], ['soap11', 'SOAP 1.1'], ['soap12', 'SOAP 1.2']]
                .map(([p, l]) => `<button type="button" class="tab-btn${req.protocol === p ? ' active' : ''}" data-proto="${p}">${l}</button>`).join('')}
            </div>
          </div>
          <div class="toolbar" style="gap:6px">
            <select class="select" id="apiModeSel" style="width:auto;padding:5px 8px;font-size:12px" title="Execution mode">
              <option value="mock"${execMode === 'mock' ? ' selected' : ''}>Mode: Local Mock / Echo</option>
              <option value="live"${execMode === 'live' ? ' selected' : ''}>Mode: Live fetch()</option>
            </select>
            <select class="select" id="apiEnvSel" style="width:auto;padding:5px 8px;font-size:12px" title="Active environment">
              ${envs.map((e) => `<option value="${esc(e.id)}"${e.id === activeEnvId ? ' selected' : ''}>Env: ${esc(e.name)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-sm" id="apiToggleCurlBtn">Import cURL</button>
          </div>
        </div>

        ${curlPanelOpen ? `<div class="api-inline-panel">
          <textarea class="textarea mono" id="apiCurlImpTa" rows="3" placeholder="Paste curl -X POST https://… -H 'Content-Type: application/json' -d '{...}'"></textarea>
          <div class="toolbar"><button type="button" class="btn btn-sm btn-yellow" id="apiCurlImpGo">Parse into Request</button><button type="button" class="btn btn-sm" id="apiCurlImpCancel">Cancel</button></div>
        </div>` : ''}

        ${savePanelOpen ? `<div class="api-inline-panel">
          <div class="studio-grid-2">
            <input class="input" id="apiSaveName" value="${esc(req.name || 'Untitled Request')}" placeholder="Request name">
            <input class="input" id="apiSaveFolder" value="${esc(req.folder || (req.protocol === 'rest' ? 'REST Starter' : 'SOAP Starter'))}" placeholder="Folder name">
          </div>
          <div class="toolbar">
            <button type="button" class="btn btn-sm btn-yellow" id="apiSaveConfirm">Save to Collection</button>
            <button type="button" class="btn btn-sm" id="apiSaveAsNew">Save as Copy</button>
            <button type="button" class="btn btn-sm" id="apiSaveCancel">Cancel</button>
          </div>
        </div>` : ''}

        <div class="api-layout${drawerOpen ? '' : ' no-drawer'}">
          ${renderDrawer()}
          <div class="api-main">
            <div class="api-urlbar">
              <select class="select api-method-sel ${methodBadgeClass(req.method, req.protocol)}" id="apiMethodSel">
                ${['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map((m) => `<option value="${m}"${req.method === m ? ' selected' : ''}>${m}</option>`).join('')}
              </select>
              <input class="input mono api-url-inp" id="apiUrlInp" value="${esc(req.url)}" placeholder="https://api.example.com/v1/resource or {{baseUrl}}/api/users">
              <button type="button" class="btn btn-dark" id="apiSendBtn">Send</button>
              <button type="button" class="btn" id="apiSaveOpenBtn">Save</button>
            </div>
            ${hasVars ? `<div class="small muted mono" id="apiResolvedPrev" style="padding:0 2px">Resolved: ${esc(resolvedUrl)}</div>` : ''}

            ${req.protocol !== 'rest' ? `<div class="api-soap-bar">
              <span class="badge-pill badge-lavender">${req.protocol === 'soap11' ? 'SOAP 1.1 (text/xml)' : 'SOAP 1.2 (application/soap+xml)'}</span>
              <input class="input mono" id="apiSoapActionInp" value="${esc(req.soapAction || '')}" placeholder="SOAPAction URI (e.g. http://example.org/Operation)" style="flex:1">
              <button type="button" class="btn btn-sm" id="apiOpenWsdlBtn">WSDL Parser</button>
            </div>` : ''}

            <div class="tabs">
              ${[['params', `Params${paramCount ? ` (${paramCount})` : ''}`], ['auth', 'Auth'], ['headers', `Headers${hdrCount ? ` (${hdrCount})` : ''}`], ['body', 'Body'], ['tests', `Tests${testCount ? ` (${testCount})` : ''}`], ['options', 'Options']]
                .map(([id, lbl]) => `<button type="button" class="tab-btn${reqTab === id ? ' active' : ''}" data-qtab="${id}">${lbl}</button>`).join('')}
            </div>

            <div class="api-req-body">${renderReqTabBody()}</div>

            ${renderResponsePane()}
          </div>
        </div>
      </div>`;

      bindEvents();
    }

    function bindEvents() {
      const q = (sel) => box.querySelector(sel);
      const qa = (sel) => box.querySelectorAll(sel);

      q('#apiToggleDrawer').onclick = () => { drawerOpen = !drawerOpen; render(); };
      qa('[data-proto]').forEach((b) => { b.onclick = () => setProtocol(b.dataset.proto); });
      q('#apiModeSel').onchange = (e) => { execMode = e.target.value; render(); };
      q('#apiEnvSel').onchange = (e) => { activeEnvId = e.target.value; render(); };
      q('#apiToggleCurlBtn').onclick = () => { curlPanelOpen = !curlPanelOpen; savePanelOpen = false; render(); };
      q('#apiSaveOpenBtn').onclick = () => { savePanelOpen = !savePanelOpen; curlPanelOpen = false; render(); };

      if (curlPanelOpen) {
        q('#apiCurlImpCancel').onclick = () => { curlPanelOpen = false; render(); };
        q('#apiCurlImpGo').onclick = () => {
          const parsed = parseCurl(q('#apiCurlImpTa').value);
          if (!parsed.url) return ctx.toast('Could not find URL in cURL command');
          req = { ...req, id: null, name: 'Imported cURL', ...parsed, params: parseQueryFromUrl(parsed.url) };
          curlPanelOpen = false;
          ctx.toast(`Imported ${req.method} (${req.protocol.toUpperCase()})`);
          render();
        };
      }

      if (savePanelOpen) {
        const doSave = (asCopy) => {
          const name = q('#apiSaveName').value.trim() || 'Untitled Request';
          const folder = q('#apiSaveFolder').value.trim() || 'General';
          req.name = name; req.folder = folder;
          const idx = collections.findIndex((c) => c.id === req.id);
          if (asCopy || idx < 0) {
            req.id = 'col_' + Date.now();
            collections.unshift(clone(req));
          } else collections[idx] = clone(req);
          writeLS(STORE_COL, collections);
          savePanelOpen = false;
          ctx.toast(`Saved "${name}"`);
          render();
        };
        q('#apiSaveConfirm').onclick = () => doSave(false);
        q('#apiSaveAsNew').onclick = () => doSave(true);
        q('#apiSaveCancel').onclick = () => { savePanelOpen = false; render(); };
      }

      // Request bar
      q('#apiMethodSel').onchange = (e) => { req.method = e.target.value; render(); };
      q('#apiUrlInp').oninput = (e) => {
        req.url = e.target.value;
        req.params = parseQueryFromUrl(req.url);
        const rp = q('#apiResolvedPrev');
        if (rp) rp.textContent = 'Resolved: ' + interpolate(req.url, envMap());
      };
      q('#apiUrlInp').onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); sendRequest(); } };
      q('#apiSendBtn').onclick = sendRequest;
      const soapAct = q('#apiSoapActionInp');
      if (soapAct) soapAct.oninput = (e) => { req.soapAction = e.target.value; };
      const openWsdl = q('#apiOpenWsdlBtn');
      if (openWsdl) openWsdl.onclick = () => { reqTab = 'body'; req.bodyMode = 'wsdl'; render(); };

      // Drawer
      qa('[data-dtab]').forEach((b) => { b.onclick = () => { drawerTab = b.dataset.dtab; render(); }; });
      if (drawerTab === 'collections' && drawerOpen) {
        q('#apiNewReqBtn').onclick = () => {
          req = { id: null, folder: 'Custom', name: 'New Request', protocol: 'rest', method: 'GET', url: '{{baseUrl}}/api/echo', soapAction: '', params: [], auth: { type: 'none', token: '', user: '', pass: '', apiKeyName: 'X-API-Key', apiKeyVal: '', apiKeyIn: 'header' }, headers: [{ on: true, k: 'Accept', v: 'application/json' }], bodyMode: 'none', bodyText: '', formRows: [], tests: [{ on: true, source: 'status', path: '', op: 'equals', expected: '200' }] };
          lastRes = null; lastTestResults = []; render();
        };
        q('#apiExpColBtn').onclick = () => ctx.downloadText(JSON.stringify({ app: 'iSmartUtilityKit-API', version: 1, collections, envs }, null, 2), 'ismartutilitykit-api-collections.json', 'application/json');
        q('#apiImpColInp').onchange = async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          try {
            const parsed = JSON.parse(await f.text());
            if (!Array.isArray(parsed.collections)) throw new Error('Expected collections array');
            collections = parsed.collections;
            if (Array.isArray(parsed.envs) && parsed.envs.length) envs = parsed.envs;
            writeLS(STORE_COL, collections); writeLS(STORE_ENV, envs);
            ctx.toast(`Imported ${collections.length} requests`); render();
          } catch (err) { ctx.toast('Import failed: ' + err.message); }
        };
        qa('[data-load-col]').forEach((el) => {
          el.onclick = (e) => {
            if (e.target.closest('[data-del-col]')) return;
            const found = collections.find((c) => c.id === el.dataset.loadCol);
            if (found) { req = clone(found); lastRes = null; lastTestResults = []; render(); }
          };
        });
        qa('[data-del-col]').forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            collections = collections.filter((c) => c.id !== btn.dataset.delCol);
            writeLS(STORE_COL, collections);
            ctx.toast('Removed from collection'); render();
          };
        });
      } else if (drawerTab === 'envs' && drawerOpen) {
        q('#apiEnvEditSel').onchange = (e) => { activeEnvId = e.target.value; render(); };
        q('#apiAddEnvVarBtn').onclick = () => { activeEnv().vars.push({ k: 'newVar', v: '' }); writeLS(STORE_ENV, envs); render(); };
        qa('[data-ek]').forEach((el) => { el.oninput = () => { activeEnv().vars[el.dataset.ek].k = el.value; writeLS(STORE_ENV, envs); }; });
        qa('[data-ev]').forEach((el) => { el.oninput = () => { activeEnv().vars[el.dataset.ev].v = el.value; writeLS(STORE_ENV, envs); }; });
        qa('[data-edel]').forEach((el) => { el.onclick = () => { activeEnv().vars.splice(Number(el.dataset.edel), 1); writeLS(STORE_ENV, envs); render(); }; });
      } else if (drawerTab === 'history' && drawerOpen) {
        q('#apiClrHistBtn').onclick = () => { history = []; writeLS(STORE_HIST, history); render(); };
        qa('[data-load-hist]').forEach((el) => {
          el.onclick = () => { const h = history[Number(el.dataset.loadHist)]; if (h) { req = clone(h.req); render(); } };
        });
      }

      // Request Tabs
      qa('[data-qtab]').forEach((b) => { b.onclick = () => { reqTab = b.dataset.qtab; render(); }; });

      if (reqTab === 'params') {
        const sync = () => {
          req.url = applyParamsToUrl(req.url, req.params);
          const rp = q('#apiResolvedPrev');
          if (rp) rp.textContent = 'Resolved: ' + interpolate(req.url, envMap());
        };
        q('#apiAddParamBtn').onclick = () => { req.params = req.params || []; req.params.push({ on: true, k: '', v: '', d: '' }); render(); };
        qa('[data-pon]').forEach((el) => { el.onchange = () => { req.params[el.dataset.pon].on = el.checked; sync(); render(); }; });
        qa('[data-pk]').forEach((el) => { el.oninput = () => { req.params[el.dataset.pk].k = el.value; sync(); q('#apiUrlInp').value = req.url; }; });
        qa('[data-pv]').forEach((el) => { el.oninput = () => { req.params[el.dataset.pv].v = el.value; sync(); q('#apiUrlInp').value = req.url; }; });
        qa('[data-pd]').forEach((el) => { el.oninput = () => { req.params[el.dataset.pd].d = el.value; }; });
        qa('[data-pdel]').forEach((el) => { el.onclick = () => { req.params.splice(Number(el.dataset.pdel), 1); sync(); render(); }; });
      } else if (reqTab === 'auth') {
        req.auth = req.auth || { type: 'none' };
        q('#apiAuthType').onchange = (e) => { req.auth.type = e.target.value; render(); };
        const bind = (id, key) => { const el = q(id); if (el) el.oninput = () => { req.auth[key] = el.value; }; };
        bind('#apiAuthTok', 'token'); bind('#apiAuthUser', 'user'); bind('#apiAuthPass', 'pass');
        bind('#apiAkName', 'apiKeyName'); bind('#apiAkVal', 'apiKeyVal');
        const akIn = q('#apiAkIn'); if (akIn) akIn.onchange = () => { req.auth.apiKeyIn = akIn.value; };
      } else if (reqTab === 'headers') {
        q('#apiAddHdrBtn').onclick = () => { req.headers.push({ on: true, k: '', v: '' }); render(); };
        qa('[data-hpre-k]').forEach((b) => {
          b.onclick = () => {
            const k = b.dataset.hpreK, v = b.dataset.hpreV;
            const existing = req.headers.find((h) => h.k.toLowerCase() === k.toLowerCase());
            if (existing) { existing.on = true; existing.v = v; } else req.headers.push({ on: true, k, v });
            render();
          };
        });
        qa('[data-hon]').forEach((el) => { el.onchange = () => { req.headers[el.dataset.hon].on = el.checked; render(); }; });
        qa('[data-hk]').forEach((el) => { el.oninput = () => { req.headers[el.dataset.hk].k = el.value; }; });
        qa('[data-hv]').forEach((el) => { el.oninput = () => { req.headers[el.dataset.hv].v = el.value; }; });
        qa('[data-hdel]').forEach((el) => { el.onclick = () => { req.headers.splice(Number(el.dataset.hdel), 1); render(); }; });
      } else if (reqTab === 'body') {
        qa('[data-bm]').forEach((b) => { b.onclick = () => { req.bodyMode = b.dataset.bm; render(); }; });
        const bta = q('#apiBodyTa');
        if (bta) {
          bta.oninput = () => { req.bodyText = bta.value; };
          bta.onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); sendRequest(); } };
        }
        const jf = q('#apiJsonFmtBtn'); if (jf) jf.onclick = () => { try { req.bodyText = JSON.stringify(JSON.parse(req.bodyText), null, 2); render(); } catch (e) { ctx.toast('Invalid JSON: ' + e.message); } };
        const jm = q('#apiJsonMinBtn'); if (jm) jm.onclick = () => { try { req.bodyText = JSON.stringify(JSON.parse(req.bodyText)); render(); } catch (e) { ctx.toast('Invalid JSON: ' + e.message); } };
        const js = q('#apiJsonSampleBtn'); if (js) js.onclick = () => { req.bodyText = JSON.stringify({ orderId: 'ORD-101', active: true, items: [{ name: 'Widget', qty: 2, price: 499 }] }, null, 2); render(); };
        const xf = q('#apiXmlFmtBtn'); if (xf) xf.onclick = () => { const c = validateXml(req.bodyText); if (!c.ok) return ctx.toast('Invalid XML: ' + c.error); req.bodyText = formatXml(req.bodyText); render(); };
        qa('[data-soap-tpl]').forEach((b) => {
          b.onclick = () => {
            const k = b.dataset.soapTpl;
            req.bodyText = SOAP_SAMPLES[k];
            if (k === 'fx12') { req.protocol = 'soap12'; req.bodyMode = 'soap12'; req.soapAction = 'http://example.org/fx/Convert'; }
            else { req.protocol = 'soap11'; req.bodyMode = 'soap11'; req.soapAction = k === 'words11' ? 'http://www.dataaccess.com/webservicesserver/NumberToWords' : 'http://example.org/echo/EchoPing'; }
            render();
          };
        });
        const af = q('#apiAddFormBtn'); if (af) af.onclick = () => { req.formRows = req.formRows || []; req.formRows.push({ on: true, k: '', v: '' }); render(); };
        qa('[data-fon]').forEach((el) => { el.onchange = () => { req.formRows[el.dataset.fon].on = el.checked; }; });
        qa('[data-fk]').forEach((el) => { el.oninput = () => { req.formRows[el.dataset.fk].k = el.value; }; });
        qa('[data-fv]').forEach((el) => { el.oninput = () => { req.formRows[el.dataset.fv].v = el.value; }; });
        qa('[data-fdel]').forEach((el) => { el.onclick = () => { req.formRows.splice(Number(el.dataset.fdel), 1); render(); }; });

        const ws = q('#apiWsdlSampleBtn');
        if (ws) ws.onclick = () => { const r = parseWsdl(SAMPLE_WSDL); wsdlResult = { ...r, raw: SAMPLE_WSDL }; render(); };
        const wp = q('#apiWsdlParseBtn');
        if (wp) wp.onclick = () => { const raw = q('#apiWsdlTa').value; wsdlResult = { ...parseWsdl(raw), raw }; render(); };
        qa('[data-wsdl-op]').forEach((b) => {
          b.onclick = () => {
            const op = wsdlResult.ops[Number(b.dataset.wsdlOp)];
            const proto = wsdlResult.protocol || 'soap11';
            req.protocol = proto; req.method = 'POST'; req.bodyMode = proto;
            if (wsdlResult.endpoint) req.url = wsdlResult.endpoint;
            req.soapAction = op.soapAction || `${wsdlResult.tns}/${op.name}`;
            req.headers = [{ on: true, k: 'Content-Type', v: proto === 'soap12' ? 'application/soap+xml; charset=utf-8' : 'text/xml; charset=utf-8' }];
            req.bodyText = buildSoapEnvelopeFromOp(op, proto, wsdlResult.tns);
            req.name = `SOAP: ${op.name}`;
            ctx.toast(`Generated ${op.name} SOAP request`);
            render();
          };
        });
      } else if (reqTab === 'tests') {
        q('#apiAddTestBtn').onclick = () => { req.tests.push({ on: true, source: 'status', path: '', op: 'equals', expected: '200' }); render(); };
        qa('[data-tpre]').forEach((b) => {
          b.onclick = () => {
            const p = b.dataset.tpre;
            if (p === 'status') req.tests.push({ on: true, source: 'status', path: '', op: 'equals', expected: '200' });
            else if (p === 'time') req.tests.push({ on: true, source: 'time_ms', path: '', op: 'lt', expected: '500' });
            else if (p === 'json') req.tests.push({ on: true, source: 'jsonpath', path: '$.data', op: 'exists', expected: '' });
            else req.tests.push({ on: true, source: 'xml_tag', path: 'Status', op: 'contains', expected: 'OK' });
            render();
          };
        });
        qa('[data-ton]').forEach((el) => { el.onchange = () => { req.tests[el.dataset.ton].on = el.checked; }; });
        qa('[data-tsrc]').forEach((el) => { el.onchange = () => { req.tests[el.dataset.tsrc].source = el.value; }; });
        qa('[data-tpath]').forEach((el) => { el.oninput = () => { req.tests[el.dataset.tpath].path = el.value; }; });
        qa('[data-top]').forEach((el) => { el.onchange = () => { req.tests[el.dataset.top].op = el.value; }; });
        qa('[data-texp]').forEach((el) => { el.oninput = () => { req.tests[el.dataset.texp].expected = el.value; }; });
        qa('[data-tdel]').forEach((el) => { el.onclick = () => { req.tests.splice(Number(el.dataset.tdel), 1); render(); }; });
      } else if (reqTab === 'options') {
        q('#apiOptMode').onchange = (e) => { execMode = e.target.value; render(); };
        q('#apiOptTimeout').oninput = (e) => { timeoutMs = Number(e.target.value) || 15000; };
        q('#apiOptCred').onchange = (e) => { credentials = e.target.value; };
      }

      // Response tabs & actions
      qa('[data-rtab]').forEach((b) => { b.onclick = () => { resTab = b.dataset.rtab; render(); }; });
      qa('[data-clang]').forEach((b) => { b.onclick = () => { codeLang = b.dataset.clang; render(); }; });
      const copyCode = q('#apiCopyCodeBtn');
      if (copyCode) copyCode.onclick = () => { navigator.clipboard?.writeText(generateCode(codeLang, lastResolved || buildResolved())).catch(() => {}); ctx.toast(`Copied ${codeLang} snippet`); };
      const openCurl = q('#apiOpenCurlToolBtn');
      if (openCurl) openCurl.onclick = () => ctx.sendTo('http-curl', { curl: generateCode('curl', lastResolved || buildResolved()) }, 'Sent cURL to converter');
      const copyRes = q('#apiCopyResBtn');
      if (copyRes) copyRes.onclick = () => { navigator.clipboard?.writeText(lastRes?.body || '').catch(() => {}); ctx.toast('Copied response body'); };
      const dlRes = q('#apiDlResBtn');
      if (dlRes) dlRes.onclick = () => {
        const ext = (lastRes?.body || '').trim().startsWith('<') ? 'xml' : ((lastRes?.body || '').trim().startsWith('{') || (lastRes?.body || '').trim().startsWith('[') ? 'json' : 'txt');
        ctx.downloadText(lastRes?.body || '', `response-${Date.now()}.${ext}`);
      };
      const rs = q('#apiResSearch');
      if (rs) {
        rs.oninput = () => {
          const pos = rs.selectionStart;
          resSearch = rs.value;
          render();
          const n = box.querySelector('#apiResSearch');
          if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch {} }
        };
      }
      const rw = q('#apiResWrap'); if (rw) rw.onchange = () => { resWrap = rw.checked; render(); };
      qa('[data-send]').forEach((b) => {
        b.onclick = () => ctx.sendTo(b.dataset.send, { text: lastRes?.body || '' }, `Sent response to ${b.dataset.send}`);
      });
      const sm = q('#apiSwitchMockBtn'); if (sm) sm.onclick = () => { execMode = 'mock'; sendRequest(); };
      const ec = q('#apiErrCopyCurlBtn'); if (ec) ec.onclick = () => { navigator.clipboard?.writeText(generateCode('curl', lastResolved || buildResolved())).catch(() => {}); ctx.toast('Copied cURL'); };
      const sc = q('#apiErrShowCodeBtn'); if (sc) sc.onclick = () => { resTab = 'code'; render(); };
    }

    render();
  };
})();
