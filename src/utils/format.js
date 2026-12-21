import { STORE_CONFIG } from '../config/store.js';
import { getVariantPrice } from './variantPrice.js';
import { resolveVariantOptions } from './variants.js';

export { getValidOffer, getEffectivePrice, getDiscountPercent } from './price.js';

export function formatPrice(amount) {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;

  const formatted = new Intl.NumberFormat(STORE_CONFIG.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeValue);

  return `${STORE_CONFIG.currencySymbol}${formatted}`;
}

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function sanitizePhoneNumber(rawPhone) {
  return String(rawPhone ?? '').replace(/\D/g, '');
}

// Construye el pedido a partir de las líneas recibidas. El total se calcula
// sumando exactamente los precios unitarios * cantidad de cada línea para que
// coincida con el subtotal/total mostrado en el carrito.
export function buildWhatsAppMessage(items) {
  const list = Array.isArray(items) ? items : [];
  const validItems = list.filter(
    (item) => item && String(item.nombre ?? '').trim(),
  );

  let computedTotal = 0;
  const lines = validItems.map((item) => {
    const qty = Math.max(1, Math.floor(Number(item.cantidad) || 1));
    const unit = Number(item.precio) || 0;
    const lineTotal = unit * qty;
    computedTotal += lineTotal;

    const options =
      item.opciones && typeof item.opciones === 'object' && !Array.isArray(item.opciones)
        ? Object.entries(item.opciones).filter(
            ([, value]) => value != null && String(value).trim() !== '',
          )
        : [];
    const optionSummary = options.length
      ? ` (${options.map(([key, value]) => `${key}: ${String(value).trim()}`).join(', ')})`
      : '';

    return `${qty}x ${String(item.nombre).trim()}${optionSummary} (${formatPrice(unit)} c/u = ${formatPrice(lineTotal)})`;
  });

  const formattedTotal = new Intl.NumberFormat(STORE_CONFIG.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(computedTotal);

  return `Hola, me gustaría realizar el siguiente pedido (${lines.join(', ')}). *Total*: ${STORE_CONFIG.currencySymbol} ${formattedTotal} ¡Gracias!`;
}

export function buildWhatsAppContactUrl(message) {
  const phone = sanitizePhoneNumber(STORE_CONFIG.whatsappNumber);
  if (!phone || !String(message ?? '').trim()) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(String(message).trim())}`;
}

// Acepta el 2.º argumento opcional `total` por compatibilidad de llamadas
// existentes, pero el mensaje siempre calcula su total sumando las líneas.
export function buildWhatsAppUrl(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return buildWhatsAppContactUrl(buildWhatsAppMessage(items));
}

// Compra directa por WhatsApp: aplica el precio de la variante elegida y solo
// incluye en el mensaje variantes Array válidas (nunca especificaciones string).
export function buildSingleProductWhatsAppUrl(product, quantity = 1, options = {}) {
  if (!product) return null;
  const safeQty = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
  const cleanOptions = resolveVariantOptions(product, options, { withDefaults: false });
  const unitPrice = getVariantPrice(product, cleanOptions);
  return buildWhatsAppUrl(
    [{ nombre: product.nombre, precio: unitPrice, cantidad: safeQty, opciones: cleanOptions }],
    unitPrice * safeQty,
  );
}
