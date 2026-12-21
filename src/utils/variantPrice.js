/**
 * Utilidades para precios de variantes seleccionables de producto.
 *
 * Regla estricta: SOLO se aplican precios de product.precios_atributos cuando la
 * clave corresponde a un atributo Array (variante) en product.atributos y el
 * valor elegido pertenece a ese array. Las especificaciones fijas (string) y las
 * claves/valores huérfanos nunca alteran el precio.
 *
 * Forma esperada en product.precios_atributos:
 *   { "Color": { "Dorado": 45, "Plateado": 45 } }
 *
 * Si la opción seleccionada no tiene precio propio válido, se usa el precio
 * efectivo base del producto (getEffectivePrice: oferta válida o precio normal).
 */

import { getEffectivePrice } from './price.js';
import { getVariantGroups } from './variants.js';

function readValidVariantPrice(group, value) {
  if (!group || typeof group !== 'object' || Array.isArray(group)) return null;
  const raw = group[value];
  // Evita Number('') === 0 y Number(null) === 0 (precio cero accidental).
  if (raw == null || raw === '') return null;
  const price = Number(raw);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

export function getVariantPrice(product, selectedOptions = {}) {
  const base = getEffectivePrice(product);
  const map = product && product.precios_atributos;
  if (!map || typeof map !== 'object' || Array.isArray(map)) return base;

  const opts = selectedOptions && typeof selectedOptions === 'object' ? selectedOptions : {};
  // Iteramos en el orden definido por atributos para que el resultado no dependa
  // del orden de inserción de las claves en el objeto options recibido.
  for (const { key, values } of getVariantGroups(product.atributos)) {
    const selected = opts[key];
    if (selected == null || selected === '') continue;
    const selectedValue = String(selected);
    if (!values.includes(selectedValue)) continue;
    const variantPrice = readValidVariantPrice(map[key], selectedValue);
    if (variantPrice !== null) return variantPrice;
  }
  return base;
}

// Muestras representativas de precio efectivo al seleccionar variantes válidas
// (combinaciones acotadas para productos con varios ejes de variantes).
function getVariantPriceSamples(product) {
  const groups = getVariantGroups(product?.atributos);
  const base = getEffectivePrice(product);
  if (!groups.length) return [base];

  const MAX_COMBOS = 256;
  let combinations = [[]];
  for (const { key, values } of groups) {
    const next = [];
    for (const combo of combinations) {
      for (const value of values) {
        next.push([...combo, [key, value]]);
        if (next.length >= MAX_COMBOS) break;
      }
      if (next.length >= MAX_COMBOS) break;
    }
    combinations = next;
    if (combinations.length >= MAX_COMBOS) break;
  }
  return combinations.map((entries) => getVariantPrice(product, Object.fromEntries(entries)));
}

// Precio mínimo efectivo realmente alcanzable entre las opciones del producto.
// Sirve para el "Desde RD$ X" de las tarjetas del catálogo.
export function getProductMinVariantPrice(product) {
  const samples = getVariantPriceSamples(product);
  return samples.length ? Math.min(...samples) : getEffectivePrice(product);
}

// true si hay precios de variantes que difieren del precio base efectivo, lo que
// justifica mostrar "Desde ..." en la tarjeta del catálogo.
export function hasVariantPrices(product) {
  const base = getEffectivePrice(product);
  return getVariantPriceSamples(product).some((price) => price !== base);
}

// Precio a mostrar en la tarjeta del catálogo: el mínimo real entre variantes.
export function getProductDisplayPrice(product) {
  return getProductMinVariantPrice(product);
}
