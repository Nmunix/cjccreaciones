/**
 * Utilidades para imágenes de variantes seleccionables de producto.
 *
 * Forma esperada en producto.imagenes_atributos:
 *   { "Color": { "Negro": "https://...", "Blanco": "https://..." } }
 *
 * Regla estricta: solo se consultan imágenes de claves cuyo valor en
 * producto.atributos es un Array (variante seleccionable) y cuyo valor elegido
 * pertenece a ese array. Las especificaciones fijas (string) jamás reemplazan la
 * foto del producto. Si la opción elegida no tiene foto propia, se usa
 * product.imagen_url.
 */

import { getVariantGroups } from './variants.js';

export function getVariantImage(product, options = {}) {
  const map = product?.imagenes_atributos;
  const opts = options && typeof options === 'object' ? options : {};

  if (map && typeof map === 'object' && !Array.isArray(map)) {
    for (const { key, values } of getVariantGroups(product?.atributos)) {
      const rawSelected = opts[key];
      if (rawSelected == null || rawSelected === '') continue;
      const selected = String(rawSelected);
      if (!values.includes(selected)) continue;

      const group = map[key];
      if (group && typeof group === 'object' && !Array.isArray(group)) {
        const url = group[selected];
        if (typeof url === 'string' && url.trim()) return url.trim();
      }
    }
  }
  return (product && product.imagen_url) || '';
}

export function collectVariantImages(product) {
  const map = product?.imagenes_atributos;
  const out = [];
  if (!map || typeof map !== 'object' || Array.isArray(map)) return out;

  for (const { key, values } of getVariantGroups(product?.atributos)) {
    const group = map[key];
    if (!group || typeof group !== 'object' || Array.isArray(group)) continue;
    for (const value of values) {
      const url = group[value];
      if (typeof url === 'string' && url.trim()) out.push({ key, value, url: url.trim() });
    }
  }
  return out;
}

// Devuelve la clave del grupo de variante (Array) con más opciones que tenga
// imágenes configuradas para sus valores válidos. Retorna null si no aplica.
export function getPrimaryVariantKey(product) {
  const map = product?.imagenes_atributos;
  if (!map || typeof map !== 'object' || Array.isArray(map)) return null;

  let best = null;
  let bestCount = 0;
  for (const { key, values } of getVariantGroups(product?.atributos)) {
    const group = map[key];
    if (!group || typeof group !== 'object' || Array.isArray(group)) continue;
    const count = values.filter((value) => Boolean(group[value])).length;
    if (count > bestCount) {
      bestCount = count;
      best = key;
    }
  }
  return best;
}
