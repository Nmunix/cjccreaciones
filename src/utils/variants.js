/**
 * Reglas puras y compartidas de atributos de producto:
 * - Especificación fija: valor string (o primitivo) -> solo texto informativo.
 * - Variante seleccionable: valor Array no vacío -> opciones elegibles con foto
 *   y precio opcionales en imagenes_atributos / precios_atributos.
 *
 * Este módulo no importa React ni otros módulos del proyecto para poder usarse
 * tanto en componentes como en CatalogContext, useCart y scripts de Node.
 */

function normalizeOptionStrings(rawArray) {
  const seen = new Set();
  const values = [];
  for (const item of rawArray) {
    if (item == null || typeof item === 'object') continue;
    const text = String(item).trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    values.push(text);
  }
  return values;
}

export function normalizeAttributes(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;

  for (const [rawKey, value] of Object.entries(raw)) {
    const key = String(rawKey ?? '').trim();
    if (!key) continue;

    if (Array.isArray(value)) {
      result[key] = normalizeOptionStrings(value);
    } else if (value != null && typeof value !== 'object') {
      const text = String(value).trim();
      if (text) result[key] = text;
    }
  }
  return result;
}

// Grupos seleccionables: SOLO atributos cuyo valor es un Array con opciones.
export function getVariantGroups(atributos) {
  if (!atributos || typeof atributos !== 'object' || Array.isArray(atributos)) return [];
  const groups = [];
  for (const [key, raw] of Object.entries(atributos)) {
    if (!Array.isArray(raw)) continue;
    const values = normalizeOptionStrings(raw);
    if (values.length > 0) groups.push({ key, values });
  }
  return groups;
}

// Especificaciones fijas: SOLO valores no-array (string/primitivos no vacíos).
export function getFixedSpecs(atributos) {
  if (!atributos || typeof atributos !== 'object' || Array.isArray(atributos)) return [];
  const specs = [];
  for (const [key, raw] of Object.entries(atributos)) {
    if (Array.isArray(raw) || raw == null || typeof raw === 'object') continue;
    const value = String(raw).trim();
    if (value) specs.push({ key, value });
  }
  return specs;
}

// Subconjunto de grupos Array que tienen al menos una foto en una opción válida.
export function getImageVariantGroups(product) {
  const images = product?.imagenes_atributos;
  return getVariantGroups(product?.atributos).filter(({ key, values }) => {
    if (!images || typeof images !== 'object') return false;
    const groupImages = images[key];
    if (!groupImages || typeof groupImages !== 'object' || Array.isArray(groupImages)) {
      return false;
    }
    return values.some((value) => {
      const url = groupImages[value];
      return typeof url === 'string' && url.trim() !== '';
    });
  });
}

export function getDefaultVariantOptions(product) {
  return Object.fromEntries(
    getVariantGroups(product?.atributos).map(({ key, values }) => [key, values[0]]),
  );
}

/**
 * Devuelve un objeto de opciones limpio que SOLO contiene claves de variantes
 * Array válidas (nunca especificaciones string).
 * - withDefaults = true: completa cualquier grupo faltante con su 1.ª opción
 *   (ideal para carrito y selección inicial de detalle).
 * - withDefaults = false: solo incluye los valores explícitamente elegidos y
 *   válidos (ideal para precio/mensaje cuando aún no se eligió variante).
 */
export function resolveVariantOptions(product, options = {}, { withDefaults = true } = {}) {
  const source = options && typeof options === 'object' ? options : {};
  const resolved = {};
  for (const { key, values } of getVariantGroups(product?.atributos)) {
    const raw = source[key];
    const candidate = raw != null ? String(raw) : '';
    if (candidate && values.includes(candidate)) {
      resolved[key] = candidate;
    } else if (withDefaults) {
      resolved[key] = values[0];
    }
  }
  return resolved;
}

// Elimina imágenes huérfanas: solo claves con Array en atributos y opciones que
// pertenezcan a ese array, con URL string no vacía.
export function cleanVariantImages(atributos, imagenes) {
  const normalizedAttrs = normalizeAttributes(atributos);
  const result = {};
  if (!imagenes || typeof imagenes !== 'object' || Array.isArray(imagenes)) return result;

  for (const { key, values } of getVariantGroups(normalizedAttrs)) {
    const sourceGroup = imagenes[key];
    if (!sourceGroup || typeof sourceGroup !== 'object' || Array.isArray(sourceGroup)) continue;
    const cleanedGroup = {};
    for (const value of values) {
      const url = sourceGroup[value];
      if (typeof url === 'string' && url.trim()) cleanedGroup[value] = url.trim();
    }
    if (Object.keys(cleanedGroup).length > 0) result[key] = cleanedGroup;
  }
  return result;
}

// Elimina precios huérfanos: solo claves con Array en atributos, opciones del
// array y valores numéricos finitos >= 0 (ignora "" y null, que Number() haría 0).
export function cleanVariantPrices(atributos, precios) {
  const normalizedAttrs = normalizeAttributes(atributos);
  const result = {};
  if (!precios || typeof precios !== 'object' || Array.isArray(precios)) return result;

  for (const { key, values } of getVariantGroups(normalizedAttrs)) {
    const sourceGroup = precios[key];
    if (!sourceGroup || typeof sourceGroup !== 'object' || Array.isArray(sourceGroup)) continue;
    const cleanedGroup = {};
    for (const value of values) {
      const rawPrice = sourceGroup[value];
      if (rawPrice == null || rawPrice === '') continue;
      const price = Number(rawPrice);
      if (Number.isFinite(price) && price >= 0) cleanedGroup[value] = price;
    }
    if (Object.keys(cleanedGroup).length > 0) result[key] = cleanedGroup;
  }
  return result;
}

// Etiqueta en español respetando ñ y tildes: solo sube a mayúscula la primera
// letra y conserva el resto tal cual viene en el JSON. Nunca usar CSS `capitalize`
// ni regex `\b\w` (tratan la `ñ`/tildes como límite de palabra: "Tamaño" -> "TamañO").
export function formatAttributeName(name) {
  const text = String(name ?? '');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}
