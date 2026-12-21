import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getProductPath } from '../src/utils/productUrl.js';
import { getServicePath } from '../src/utils/serviceUrl.js';
import { getCategoryPath, slugify } from '../src/utils/categoryUrl.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fallbackSiteUrl = 'https://store.cjccreaciones.workers.dev';
const ROWS_PAGE_SIZE = 1000;
const MAX_PAGES_PER_TABLE = 50;

// Rutas reales registradas en src/App.jsx. /categoria/servicios la sirve
// CategoryPage como sección de servicios (slug === 'servicios').
const servicesSectionPath = '/categoria/servicios';
const offersSectionPath = '/ofertas';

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

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character]);
}

// Lectura paginada de Supabase REST (evita el corte silencioso en 1000 filas al
// escalar el catálogo). Devuelve [] si no hay credenciales o si falla la red para
// no romper el build; usa las mismas URLs de src/utils que la SPA.
async function fetchSupabaseRows(supabaseUrl, apiKey, table, select) {
  if (!supabaseUrl || !apiKey) return [];
  const allRows = [];
  try {
    for (let page = 0; page < MAX_PAGES_PER_TABLE; page += 1) {
      const endpoint = new URL(`/rest/v1/${table}`, supabaseUrl);
      endpoint.searchParams.set('select', select);
      endpoint.searchParams.set('limit', String(ROWS_PAGE_SIZE));
      endpoint.searchParams.set('offset', String(page * ROWS_PAGE_SIZE));

      const response = await fetch(endpoint, {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error(`Supabase respondió HTTP ${response.status}`);
      const rows = await response.json();
      const batch = Array.isArray(rows) ? rows : [];
      allRows.push(...batch);
      if (batch.length < ROWS_PAGE_SIZE) break;
    }
    return allRows;
  } catch (error) {
    console.warn(`No se pudieron consultar ${table} en Supabase: ${error.message}`);
    return [];
  }
}

// Regla compartida con la tienda pública: activo cuando `activo !== false`
// (null o ausente en filas antiguas se trata como activo). Nunca depende de `destacado`.
function isActiveRow(row) {
  return Boolean(row && row.activo !== false);
}

async function fetchProducts(supabaseUrl, apiKey) {
  const rows = await fetchSupabaseRows(supabaseUrl, apiKey, 'productos', 'id,nombre,categoria,activo');
  return rows.filter((row) => row?.id != null && row?.nombre && isActiveRow(row));
}

async function fetchServices(supabaseUrl, apiKey) {
  const rows = await fetchSupabaseRows(supabaseUrl, apiKey, 'servicios', 'id,nombre,activo');
  return rows.filter((row) => row?.id != null && row?.nombre && isActiveRow(row));
}

async function fetchCategories(supabaseUrl, apiKey) {
  const rows = await fetchSupabaseRows(supabaseUrl, apiKey, 'categorias', 'id,nombre,slug');
  return rows.filter((row) => row && row.nombre);
}

// En promociones la columna se llama `activa` (no `activo` como en productos/servicios).
async function fetchActivePromotions(supabaseUrl, apiKey) {
  const rows = await fetchSupabaseRows(supabaseUrl, apiKey, 'promociones', 'titulo,activa');
  return rows.filter((row) => row?.titulo && row.activa !== false);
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
  const [products, services, categories, activePromotions] = await Promise.all([
    fetchProducts(supabaseUrl, apiKey),
    fetchServices(supabaseUrl, apiKey),
    fetchCategories(supabaseUrl, apiKey),
    fetchActivePromotions(supabaseUrl, apiKey),
  ]);

  // Mapa url -> { changefreq, priority } (deduplica automáticamente).
  const entries = new Map();

  for (const product of products) {
    const relativePath = getProductPath(product);
    entries.set(`${site.origin}${relativePath}`, { changefreq: 'weekly', priority: 0.8 });
  }

  // Categorías dadas de alta en Supabase (slug canónico getCategorySlug, igual
  // que CategoryCard y CategoryPage).
  const knownCategorySlugs = new Set();
  for (const category of categories) {
    knownCategorySlugs.add(slugify(category.nombre));
    if (category.slug) knownCategorySlugs.add(slugify(category.slug));
    const relativePath = getCategoryPath(category);
    entries.set(`${site.origin}${relativePath}`, { changefreq: 'weekly', priority: 0.7 });
  }

  // Categorías que solo existen como texto en productos activos (no dadas de
  // alta en `categorias`): CategoryPage también sirve esa URL canónica.
  for (const product of products) {
    const name = String(product.categoria ?? '').trim();
    if (!name) continue;
    const nameSlug = slugify(name);
    if (!nameSlug || knownCategorySlugs.has(nameSlug)) continue;
    entries.set(`${site.origin}${getCategoryPath({ nombre: name })}`, {
      changefreq: 'weekly',
      priority: 0.6,
    });
  }

  for (const promotion of activePromotions) {
    const promoSlug = slugify(promotion.titulo);
    if (!promoSlug) continue;
    entries.set(`${site.origin}/promocion/${encodeURIComponent(promoSlug)}`, {
      changefreq: 'weekly',
      priority: 0.6,
    });
  }

  for (const service of services) {
    entries.set(`${site.origin}${getServicePath(service)}`, { changefreq: 'monthly', priority: 0.6 });
  }

  // Rutas estáticas/secciones principales al final para fijar sus prioridades.
  entries.set(`${site.origin}/`, { changefreq: 'daily', priority: 1.0 });
  entries.set(`${site.origin}${offersSectionPath}`, { changefreq: 'daily', priority: 0.8 });
  entries.set(`${site.origin}${servicesSectionPath}`, { changefreq: 'weekly', priority: 0.7 });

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
      `(${products.length} productos activos, ${categories.length} categorías, ` +
      `${activePromotions.length} promociones activas, ${services.length} servicios activos).`,
  );
}

main().catch((error) => {
  console.error(`Error generando sitemap: ${error.message}`);
  process.exitCode = 1;
});
