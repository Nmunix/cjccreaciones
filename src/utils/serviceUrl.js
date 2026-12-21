function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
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

export function getServicePublicToken(id) {
  return publicToken(id);
}

export function getServiceSlug(service) {
  const name = slugify(service?.nombre) || 'servicio';
  return `${name}-${publicToken(service?.id)}`;
}

export function getServicePath(service) {
  return `/servicio/${encodeURIComponent(getServiceSlug(service))}`;
}
