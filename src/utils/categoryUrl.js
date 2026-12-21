/**
 * Utilidades puras para slugs y URLs de categoría (y slugs de promociones).
 * Compartidas por componentes React y por scripts/generate-sitemap.js (Node ESM)
 * para garantizar que el sitemap y la SPA generan exactamente las mismas URLs.
 */
export function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const slugifyCategory = slugify;

export function getCategorySlug(category) {
  const source = typeof category === 'string' ? { nombre: category } : category;
  return slugify(source?.slug || source?.nombre);
}

export function getCategoryPath(category) {
  const slug = getCategorySlug(category) || 'categoria';
  return `/categoria/${encodeURIComponent(slug)}`;
}
