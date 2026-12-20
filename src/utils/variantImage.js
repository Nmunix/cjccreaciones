/**
 * Utilidades para imágenes de variante/atributo de producto.
 *
 * Forma esperada en producto.imagenes_atributos:
 *   { color: { Negro: "https://...", Blanco: "https://..." } }
 *
 * Si un atributo o valor no tiene entrada, se hace fallback a product.imagen_url.
 */

export function getVariantImage(product, options = {}) {
  const map = product && product.imagenes_atributos;
  if (map && typeof map === "object") {
    const opts = options && typeof options === "object" ? options : {};
    for (const [key, value] of Object.entries(opts)) {
      if (value == null || value === "") continue;
      const group = map[key];
      if (group && typeof group === "object" && group[value]) {
        return group[value];
      }
    }
  }
  return (product && product.imagen_url) || "";
}

export function collectVariantImages(product) {
  const map = product && product.imagenes_atributos;
  const out = [];
  if (map && typeof map === "object") {
    for (const [key, group] of Object.entries(map)) {
      if (!group || typeof group !== "object") continue;
      for (const [value, url] of Object.entries(group)) {
        if (url) out.push({ key, value, url });
      }
    }
  }
  return out;
}

// Devuelve la clave del atributo que conduce las imágenes de variante: la que
// tiene entradas en imagenes_atributos y además existe en los atributos del
// producto. Se prefiere la de más opciones. Retorna null si ninguna aplica.
export function getPrimaryVariantKey(product) {
  const map = product && product.imagenes_atributos;
  const attrs = product && product.atributos;
  if (!map || typeof map !== "object" || !attrs || typeof attrs !== "object") {
    return null;
  }
  let best = null;
  let bestCount = -1;
  for (const key of Object.keys(map)) {
    if (!Object.prototype.hasOwnProperty.call(attrs, key)) continue;
    const raw = attrs[key];
    const values = Array.isArray(raw) ? raw : raw == null || raw === '' ? [] : [raw];
    const count = values.length;
    if (count > bestCount) {
      bestCount = count;
      best = key;
    }
  }
  return best;
}
