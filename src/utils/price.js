/**
 * Cálculo base de precios y ofertas (sin dependencias) para romper el ciclo
 * format.js <-> variantPrice.js. Se re-exportan desde format.js para mantener
 * compatibles todas las importaciones existentes.
 */
export function getValidOffer(product) {
  const price = Number(product?.precio);
  const offer = Number(product?.precio_oferta);
  return Number.isFinite(offer) && offer > 0 && Number.isFinite(price) && offer < price ? offer : null;
}

export function getEffectivePrice(product) {
  return getValidOffer(product) ?? (Number(product?.precio) || 0);
}

export function getDiscountPercent(product) {
  const offer = getValidOffer(product);
  const price = Number(product?.precio);
  return offer ? Math.round((1 - offer / price) * 100) : 0;
}
