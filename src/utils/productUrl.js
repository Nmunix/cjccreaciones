function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Stable opaque token derived from the database ID. The database ID itself
// stays internal; the token keeps URLs unique without requiring a schema change.
function publicToken(id) {
  const mask = (1n << 64n) - 1n;
  let hash = 14695981039346656037n;
  for (const character of String(id ?? '')) {
    hash ^= BigInt(character.codePointAt(0));
    hash = (hash * 1099511628211n) & mask;
  }
  return hash.toString(36);
}

export function getProductPublicToken(id) {
  return publicToken(id);
}

export function getProductSlug(product) {
  const name = slugify(product?.nombre) || 'producto';
  return `${name}-${publicToken(product?.id)}`;
}

export function getProductPath(product) {
  return `/producto/${encodeURIComponent(getProductSlug(product))}`;
}
