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
