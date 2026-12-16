/**
 * Configuración central de la tienda.
 *
 * Puedes cambiar el número de WhatsApp y la moneda directamente aquí,
 * o definir VITE_WHATSAPP_NUMBER y VITE_CURRENCY_SYMBOL en tu archivo .env
 * (y en Cloudflare Pages -> Settings -> Environment Variables).
 */
export const STORE_CONFIG = {
  name: 'CJC Creaciones',
  subtitle: 'Piezas seleccionadas de diseño minimalista. Ordena directo por WhatsApp.',

  // Reemplaza por tu número con código de país, sin "+", espacios ni guiones (ej: 18095551234)
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER?.trim() || '18095551234',

  // Símbolo de moneda a mostrar (ej: 'RD$' o 'USD$')
  currencySymbol: import.meta.env.VITE_CURRENCY_SYMBOL?.trim() || 'RD$',

  // Configuración regional para separadores de miles y decimales (es-DO -> 1,200.00)
  locale: 'es-DO',
};
