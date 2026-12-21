/**
 * Utilidades para precios de variante/atributo de producto.
 *
 * Forma esperada en product.precios_atributos:
 *   { "Color": { "Dorado": 45, "Plateado": 45 } }
 *
 * Si una opción no tiene un precio propio definido, se hace fallback al precio
 * efectivo base del producto (getEffectivePrice).
 */

import { getEffectivePrice } from './format.js';

// Devuelve el precio numérico para la variante seleccionada. Si la opción
// elegida tiene un precio propio en product.precios_atributos, lo usa; de lo
// contrario, hace fallback a getEffectivePrice(product).
export function getVariantPrice(product, selectedOptions = {}) {
  const base = getEffectivePrice(product);
  const map = product && product.precios_atributos;
  if (!map || typeof map !== 'object') return base;

  const opts = selectedOptions && typeof selectedOptions === 'object' ? selectedOptions : {};
  for (const [key, value] of Object.entries(opts)) {
    if (value == null || value === '') continue;
    const group = map[key];
    if (group && typeof group === 'object') {
      const price = Number(group[value]);
      if (Number.isFinite(price) && price >= 0) return price;
    }
  }
  return base;
}

// Precio mínimo efectivo entre el precio base y todos los precios de variante.
// Sirve para el "Desde RD$ X" de las tarjetas del catálogo.
export function getProductMinVariantPrice(product) {
  const base = getEffectivePrice(product);
  const map = product && product.precios_atributos;
  if (!map || typeof map !== 'object') return base;

  let min = base;
  for (const group of Object.values(map)) {
    if (!group || typeof group !== 'object') continue;
    for (const raw of Object.values(group)) {
      const price = Number(raw);
      if (Number.isFinite(price) && price > 0 && price < min) min = price;
    }
  }
  return min;
}

// true si algún precio de variante difiere del precio base efectivo, lo que
// justifica mostrar "Desde ..." en la tarjeta del catálogo.
export function hasVariantPrices(product) {
  const base = getEffectivePrice(product);
  const map = product && product.precios_atributos;
  if (!map || typeof map !== 'object') return false;

  for (const group of Object.values(map)) {
    if (!group || typeof group !== 'object') continue;
    for (const raw of Object.values(group)) {
      const price = Number(raw);
      if (Number.isFinite(price) && price > 0 && price !== base) return true;
    }
  }
  return false;
}

// Precio a mostrar en la tarjeta del catálogo: el mínimo entre el precio base
// efectivo y los precios de variante.
export function getProductDisplayPrice(product) {
  return getProductMinVariantPrice(product);
}
