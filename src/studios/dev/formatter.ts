export type FormatLang =
  | 'json'
  | 'javascript'
  | 'typescript'
  | 'html'
  | 'css'
  | 'scss'
  | 'yaml'
  | 'markdown'
  | 'sql';

export interface FormatOptions {
  tabWidth: 2 | 4;
  singleQuote: boolean;
  semi: boolean;
  printWidth: 80 | 100 | 120;
  trailingComma: 'none' | 'es5' | 'all';
}

function basicSqlFormat(raw: string, spaces: number): string {
  const indent = ' '.repeat(spaces);
  let s = raw.trim().replace(/\s+/g, ' ');
  const major = /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET|UNION ALL|UNION|WITH|VALUES|SET|LEFT JOIN|RIGHT JOIN|INNER JOIN|FULL OUTER JOIN|JOIN|ON|INSERT INTO|UPDATE|DELETE FROM|CREATE TABLE)\b/gi;
  s = s.replace(major, (m) => `\n${m.toUpperCase()}`);
  s = s.replace(/,\s*/g, `,\n${indent}`);
  return s.trim();
}

export async function formatCode(code: string, lang: FormatLang, opts: FormatOptions): Promise<string> {
  if (lang === 'sql') return basicSqlFormat(code, opts.tabWidth);
  if (lang === 'json') {
    const parsed = JSON.parse(code);
    return JSON.stringify(parsed, null, opts.tabWidth);
  }
  const prettier = await import('prettier/standalone');
  const plugins: unknown[] = [];
  let parser: string;

  if (lang === 'javascript') {
    const [babel, estree] = await Promise.all([
      import('prettier/plugins/babel'),
      import('prettier/plugins/estree'),
    ]);
    plugins.push(babel.default || babel, estree.default || estree);
    parser = 'babel';
  } else if (lang === 'typescript') {
    const [ts, estree] = await Promise.all([
      import('prettier/plugins/typescript'),
      import('prettier/plugins/estree'),
    ]);
    plugins.push(ts.default || ts, estree.default || estree);
    parser = 'typescript';
  } else if (lang === 'html') {
    const html = await import('prettier/plugins/html');
    plugins.push(html.default || html);
    parser = 'html';
  } else if (lang === 'css' || lang === 'scss') {
    const postcss = await import('prettier/plugins/postcss');
    plugins.push(postcss.default || postcss);
    parser = lang;
  } else if (lang === 'yaml') {
    const yaml = await import('prettier/plugins/yaml');
    plugins.push(yaml.default || yaml);
    parser = 'yaml';
  } else {
    const md = await import('prettier/plugins/markdown');
    plugins.push(md.default || md);
    parser = 'markdown';
  }

  return prettier.format(code, {
    parser,
    plugins: plugins as never[],
    tabWidth: opts.tabWidth,
    singleQuote: opts.singleQuote,
    semi: opts.semi,
    printWidth: opts.printWidth,
    trailingComma: opts.trailingComma,
  });
}

export function minifyCode(code: string, lang: FormatLang): string {
  if (lang === 'json') return JSON.stringify(JSON.parse(code));
  if (lang === 'css' || lang === 'scss') {
    return code
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,>+~])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim();
  }
  if (lang === 'html') {
    return code
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' ');
}

export function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeysDeep);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort()
        .map((k) => [k, sortJsonKeysDeep((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

export async function jsonToYaml(jsonStr: string): Promise<string> {
  const yaml = await import('js-yaml');
  const parsed = JSON.parse(jsonStr);
  return yaml.dump(parsed, { indent: 2, lineWidth: 100 });
}

export async function yamlToJson(yamlStr: string, spaces = 2): Promise<string> {
  const yaml = await import('js-yaml');
  const parsed = yaml.load(yamlStr);
  return JSON.stringify(parsed, null, spaces);
}

const pascal = (s: string): string =>
  s
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('') || 'Item';

export function jsonToTypeScript(jsonStr: string, rootName = 'Root'): string {
  const parsed = JSON.parse(jsonStr);
  const interfaces: string[] = [];
  const emit = (val: unknown, name: string): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (!val.length) return 'unknown[]';
      const elem = emit(val[0], `${name}Item`);
      return elem.includes(' ') || elem.includes('|') ? `(${elem})[]` : `${elem}[]`;
    }
    if (typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>);
      const fields = entries.map(([k, v]) => {
        const safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return `  ${safeKey}: ${emit(v, pascal(k))};`;
      });
      interfaces.push(`export interface ${name} {\n${fields.join('\n')}\n}`);
      return name;
    }
    return typeof val;
  };
  const rootType = emit(parsed, rootName);
  if (rootType !== rootName) {
    interfaces.push(`export type ${rootName} = ${rootType};`);
  }
  return interfaces.join('\n\n');
}

export function jsonToGoStruct(jsonStr: string, rootName = 'Root'): string {
  const parsed = JSON.parse(jsonStr);
  const structs: string[] = [];
  const emit = (val: unknown, name: string): string => {
    if (val === null) return 'any';
    if (Array.isArray(val)) {
      if (!val.length) return '[]any';
      return `[]${emit(val[0], `${name}Item`)}`;
    }
    if (typeof val === 'object') {
      const fields = Object.entries(val as Record<string, unknown>).map(([k, v]) => {
        return `\t${pascal(k)} ${emit(v, pascal(k))} \`json:"${k}"\``;
      });
      structs.push(`type ${name} struct {\n${fields.join('\n')}\n}`);
      return name;
    }
    if (typeof val === 'number') return Number.isInteger(val) ? 'int64' : 'float64';
    if (typeof val === 'boolean') return 'bool';
    return 'string';
  };
  const rootType = emit(parsed, rootName);
  if (rootType !== rootName) structs.push(`type ${rootName} ${rootType}`);
  return structs.join('\n\n');
}

export function jsonToSqlCreate(jsonStr: string, tableName = 'records'): string {
  const parsed = JSON.parse(jsonStr);
  const sample = Array.isArray(parsed) ? (parsed[0] ?? {}) : parsed;
  if (!sample || typeof sample !== 'object' || Array.isArray(sample)) {
    throw new Error('JSON must be an object or array of objects.');
  }
  const cols = Object.entries(sample as Record<string, unknown>).map(([k, v]) => {
    const col = k.replace(/[^A-Za-z0-9_]+/g, '_');
    let type = 'TEXT';
    if (typeof v === 'number') type = Number.isInteger(v) ? 'INTEGER' : 'REAL';
    else if (typeof v === 'boolean') type = 'BOOLEAN';
    else if (v && typeof v === 'object') type = 'JSONB';
    return `  "${col}" ${type}`;
  });
  return `CREATE TABLE "${tableName.replace(/[^A-Za-z0-9_]+/g, '_')}" (\n${cols.join(',\n')}\n);`;
}

export const FORMAT_SAMPLES: Record<FormatLang, string> = {
  json: `{"z":3,"user":{"name":"Asha Rao","roles":["admin","editor"],"active":true},"items":[{"sku":"SKU-1","price":499.5},{"sku":"SKU-2","price":1200}],"a":1}`,
  javascript: `const greet=(name,role='dev')=>{const msg={user:name,role,ts:Date.now()};return console.log(msg),msg};export{greet}`,
  typescript: `interface User{id:string;name:string;score?:number}export const rank=(users:User[]):User[]=>[...users].sort((a,b)=>(b.score??0)-(a.score??0))`,
  html: `<!DOCTYPE html><html><head><title>Demo</title></head><body><main class="card"><h1>Hello</h1><p>World <strong>v5</strong></p></main></body></html>`,
  css: `.card{display:flex;flex-direction:column;gap:8px;padding:16px;border:1px solid #e2e8f0;border-radius:10px;background:#fff}`,
  scss: `$accent:#2563eb;.btn{background:$accent;color:#fff;&:hover{background:darken($accent,8%)}}`,
  yaml: `service: ismartkit-pro\nversion: 5\nfeatures:\n  - prettier\n  - ajv\n  - diff\nruntime: { browser: true, offline: true }`,
  markdown: `# Release Notes\n- Added **Prettier v3** standalone\n- Added   AJV   JSON Schema validator\n|Feature|Status|\n|---|---|\n|Diff|Done|`,
  sql: `select u.id, u.name, count(o.id) as orders, sum(o.total) as rev from users u left join orders o on o.user_id = u.id where u.active = 1 group by u.id, u.name order by rev desc limit 20;`,
};
