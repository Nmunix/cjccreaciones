import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fallbackSiteUrl = 'https://store.cjccreaciones.workers.dev';

// Ruta de la sección de servicios. App.jsx define `/categoria/:slug` y
// CategoryPage trata `slug === 'servicios'` como la sección de servicios,
// por lo que `/categoria/servicios` es una ruta válida y alcanzable.
const servicesSectionPath = '/categoria/servicios';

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
    .replace(/[̀-ͯ]/g, '')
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
  return String(value).replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character]);
}

// Lectura genérica de Supabase con el mismo manejo de fallback que usa fetchProducts.
// Devuelve [] si no hay credenciales o si la consulta falla, para no romper el build.
async function fetchSupabaseRows(supabaseUrl, apiKey, table, select) {
  if (!supabaseUrl || !apiKey) return [];
  try {
    const endpoint = new URL(`/rest/v1/${table}?select=${encodeURIComponent(select)}`, supabaseUrl);
    const response = await fetch(endpoint, {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Supabase respondió HTTP ${response.status}`);
    const rows = await response.json();
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    console.warn(`No se pudieron consultar ${table} en Supabase: ${error.message}`);
    return [];
  }
}

async function fetchProducts(supabaseUrl, apiKey) {
  const rows = await fetchSupabaseRows(supabaseUrl, apiKey, 'productos', 'id,nombre');
  return rows.filter((row) => row?.id != null && row?.nombre);
}

// Servicios activos: misma lógica de lectura/fallback que productos.
// Un servicio se considera activo cuando `activo` no es false (demo o inexistente => activo).
async function fetchServices(supabaseUrl, apiKey) {
  const rows = await fetchSupabaseRows(supabaseUrl, apiKey, 'servicios', 'id,nombre,activo');
  return rows.filter((row) => row?.id != null && row?.nombre && row?.activo !== false);
}

// Ruta de detalle de un servicio. La app actual NO tiene una página de detalle
// por servicio (ServicesSection abre cada servicio vía WhatsApp), por lo que no
// existe una ruta de detalle. Por eso devolvemos null y NO se generan URLs
// individuales, tal como pide el requerimiento ("si existe una ruta de detalle").
//
// Si en el futuro se añade una ruta de detalle (p.ej. `/servicio/:slug`), basta
// con implementar aquí la generación del slug a partir de `service.nombre` e
// `service.id`, del mismo modo que `productPath`.
function servicePath(service) {
  return null;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function buildUrlEntry(url, { lastmod, changefreq = 'weekly', priority = 0.5 }) {
  const lastmodLine = lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>\n` : '';
  return [
    '  <url>',
    `    <loc>${escapeXml(url)}</loc>`,
    lastmodLine.trimEnd(),
    `    <changefreq>${escapeXml(changefreq)}</changefreq>`,
    `    <priority>${escapeXml(String(priority))}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

async function main() {
  const env = await loadBuildEnv();
  const baseUrl = (env.VITE_SITE_URL || env.SITE_URL || fallbackSiteUrl).replace(/\/+$/, '');
  const site = new URL(baseUrl);
  if (site.protocol !== 'https:') throw new Error('La URL pública del sitemap debe usar HTTPS.');

  const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const apiKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY;

  const lastmod = todayIso();
  const products = await fetchProducts(supabaseUrl, apiKey);
  const services = await fetchServices(supabaseUrl, apiKey);

  // url -> { changefreq, priority }
  const entries = new Map();
  entries.set(`${site.origin}/`, { changefreq: 'daily', priority: 1.0 });

  for (const product of products) {
    entries.set(`${site.origin}${productPath(product)}`, { changefreq: 'weekly', priority: 0.8 });
  }

  // Sección principal de servicios (ruta válida: /categoria/servicios).
  entries.set(`${site.origin}${servicesSectionPath}`, { changefreq: 'weekly', priority: 0.7 });

  // URLs de detalle por servicio SOLO si existe una ruta de detalle (hoy: no).
  let servicesWithDetail = 0;
  for (const service of services) {
    const path = servicePath(service);
    if (path) {
      entries.set(`${site.origin}${path}`, { changefreq: 'monthly', priority: 0.6 });
      servicesWithDetail += 1;
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    [...entries.entries()]
      .map(([url, meta]) => buildUrlEntry(url, { ...meta, lastmod }))
      .join('\n'),
    '</urlset>',
    '',
  ].join('\n');

  const publicPath = path.join(projectRoot, 'public', 'sitemap.xml');
  await mkdir(path.dirname(publicPath), { recursive: true });
  await writeFile(publicPath, xml, 'utf8');
  console.log(
    `Sitemap generado: ${entries.size} URL(s) en public/sitemap.xml ` +
      `(${products.length} productos, ${services.length} servicios activos consultados, ` +
      `${servicesWithDetail} con ruta de detalle).`
  );
}

main().catch((error) => {
  console.error(`Error generando sitemap: ${error.message}`);
  process.exitCode = 1;
});
