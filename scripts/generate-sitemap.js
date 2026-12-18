import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fallbackSiteUrl = 'https://store.cjccreaciones.workers.dev';

function parseEnvFile(contents) {
  const values = {};
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, '');
    }
    values[match[1]] = value;
  }
  return values;
}

async function loadBuildEnv() {
  const values = {};
  for (const filename of ['.env', '.env.local', '.env.production', '.env.production.local']) {
    try {
      Object.assign(values, parseEnvFile(await readFile(path.join(projectRoot, filename), 'utf8')));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return { ...values, ...process.env };
}

function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function publicToken(id) {
  const mask = (1n << 64n) - 1n;
  let hash = 14695981039346656037n;
  for (const character of String(id ?? '')) {
    hash ^= BigInt(character.codePointAt(0));
    hash = (hash * 1099511628211n) & mask;
  }
  return hash.toString(36);
}

function productPath(product) {
  const slug = `${slugify(product.nombre) || 'producto'}-${publicToken(product.id)}`;
  return `/producto/${encodeURIComponent(slug)}`;
}

function escapeXml(value) {
  return String(value).replace(/[<>&'\"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character]);
}

async function fetchProducts(supabaseUrl, apiKey) {
  if (!supabaseUrl || !apiKey) return [];
  try {
    const endpoint = new URL('/rest/v1/productos?select=id,nombre', supabaseUrl);
    const response = await fetch(endpoint, {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Supabase respondió HTTP ${response.status}`);
    const rows = await response.json();
    return Array.isArray(rows) ? rows.filter((row) => row?.id != null && row?.nombre) : [];
  } catch (error) {
    console.warn(`No se pudieron consultar productos de Supabase: ${error.message}`);
    return [];
  }
}

async function main() {
  const env = await loadBuildEnv();
  const baseUrl = (env.VITE_SITE_URL || env.SITE_URL || fallbackSiteUrl).replace(/\/+$/, '');
  const site = new URL(baseUrl);
  if (site.protocol !== 'https:') throw new Error('La URL pública del sitemap debe usar HTTPS.');

  const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const apiKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY;
  const products = await fetchProducts(supabaseUrl, apiKey);
  const urls = new Set([`${site.origin}/`]);
  for (const product of products) urls.add(`${site.origin}${productPath(product)}`);

  const entries = [...urls]
    .map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
  const publicPath = path.join(projectRoot, 'public', 'sitemap.xml');
  await mkdir(path.dirname(publicPath), { recursive: true });
  await writeFile(publicPath, xml, 'utf8');
  console.log(`Sitemap generado: ${urls.size} URL(s) en public/sitemap.xml`);
}

main().catch((error) => {
  console.error(`Error generando sitemap: ${error.message}`);
  process.exitCode = 1;
});
