import { STORE_CONFIG } from '../config/store.js';
import { getVariantPrice } from './variantPrice.js';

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

export function buildWhatsAppMessage(items, total) {
  const products = items
    .map((item) => {
      const qty = Math.max(1, Number(item.cantidad) || 1);
      const unit = Number(item.precio) || 0;
      const lineTotal = unit * qty;
      const optionSummary = item.opciones && Object.keys(item.opciones).length
        ? ` (${Object.entries(item.opciones).map(([key, value]) => `${key}: ${value}`).join(', ')})`
        : '';
      return `${qty}x ${String(item.nombre ?? '').trim()}${optionSummary} (${formatPrice(unit)} c/u = ${formatPrice(lineTotal)})`;
    })
    .filter((name) => !/^\d+x\s*$/.test(name))
    .join(', ');
  const formattedTotal = new Intl.NumberFormat(STORE_CONFIG.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(total) || 0);

  return `Hola, me gustaría realizar el siguiente pedido (${products}). *Total*: ${STORE_CONFIG.currencySymbol} ${formattedTotal} ¡Gracias!`;
}

export function buildWhatsAppContactUrl(message) {
  const phone = sanitizePhoneNumber(STORE_CONFIG.whatsappNumber);
  if (!phone || !String(message ?? '').trim()) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(String(message).trim())}`;
}

export function buildWhatsAppUrl(items, total) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return buildWhatsAppContactUrl(buildWhatsAppMessage(items, total));
}

export function buildSingleProductWhatsAppUrl(product, quantity = 1, options = {}) {
  if (!product) return null;
  const safeQty = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
  const unitPrice = getVariantPrice(product, options);
  return buildWhatsAppUrl(
    [{ nombre: product.nombre, precio: unitPrice, cantidad: safeQty, opciones: options }],
    unitPrice * safeQty
  );
}
