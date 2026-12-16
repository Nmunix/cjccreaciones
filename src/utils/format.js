import { STORE_CONFIG } from '../config/store.js';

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
  const lines = items.map((item) => {
    const subtotal = (Number(item.precio) || 0) * item.cantidad;
    return `• ${item.cantidad}x ${item.nombre} — ${formatPrice(subtotal)}`;
  });

  return [
    `Hola, me gustaría realizar el siguiente pedido en *${STORE_CONFIG.name}*:`,
    '',
    ...lines,
    '',
    `*Total: ${formatPrice(total)}*`,
    '',
    '¡Gracias!',
  ].join('\n');
}

export function buildWhatsAppUrl(items, total) {
  const phone = sanitizePhoneNumber(STORE_CONFIG.whatsappNumber);
  if (!phone || items.length === 0) {
    return null;
  }

  const message = buildWhatsAppMessage(items, total);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
