import { useCallback, useEffect, useMemo, useState } from 'react';
import { getVariantImage } from '../utils/variantImage.js';
import { getVariantPrice } from '../utils/variantPrice.js';
import { resolveVariantOptions } from '../utils/variants.js';

const STORAGE_KEY = 'cjc_catalog_cart_v1';

function sortOptionsObject(opciones) {
  const sorted = {};
  if (!opciones || typeof opciones !== 'object' || Array.isArray(opciones)) return sorted;
  for (const key of Object.keys(opciones).sort()) {
    const value = opciones[key];
    if (value == null || String(value).trim() === '') continue;
    sorted[key] = String(value);
  }
  return sorted;
}

// Clave única canónica de una línea de carrito: producto + opciones de variante
// con claves ordenadas. Las variantes distintas generan cartKey distinta.
export function buildCartKey(productId, opciones = {}) {
  return `${productId}:${JSON.stringify(sortOptionsObject(opciones))}`;
}

function readStoredCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const mergedByKey = new Map();
    for (const item of parsed) {
      if (
        !item ||
        (typeof item.id !== 'string' && typeof item.id !== 'number') ||
        typeof item.nombre !== 'string' ||
        !Number.isFinite(Number(item.cantidad)) ||
        Number(item.cantidad) <= 0
      ) {
        continue;
      }

      const opciones = sortOptionsObject(item.opciones);
      const cartKey = buildCartKey(item.id, opciones);
      const quantity = Math.min(99, Math.floor(Number(item.cantidad)));
      const existing = mergedByKey.get(cartKey);

      if (existing) {
        existing.cantidad = Math.min(99, existing.cantidad + quantity);
      } else {
        mergedByKey.set(cartKey, {
          id: item.id,
          nombre: item.nombre,
          precio: Number(item.precio) || 0,
          precio_original: Number(item.precio_original) || Number(item.precio) || 0,
          imagen_url: typeof item.imagen_url === 'string' ? item.imagen_url : '',
          categoria: typeof item.categoria === 'string' ? item.categoria : '',
          opciones,
          cartKey,
          cantidad: quantity,
        });
      }
    }
    return Array.from(mergedByKey.values());
  } catch {
    return [];
  }
}

export function useCart() {
  const [items, setItems] = useState(readStoredCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignora errores de almacenamiento (ej. navegación privada restringida)
    }
  }, [items]);

  const addItem = useCallback((product, quantity = 1, opciones) => {
    if (!product || product.id == null) return;
    const amount = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
    // Solo variantes Array (string fijos nunca entran a opciones). Si el caller
    // no elige opciones (quick-add), se usa la opción por defecto de cada grupo
    // para que el ítem guarde su atributo, precio y foto correctos.
    const cleanOptions = resolveVariantOptions(product, opciones, { withDefaults: true });
    const cartKey = buildCartKey(product.id, cleanOptions);
    const unitPrice = getVariantPrice(product, cleanOptions);
    const imageUrl = getVariantImage(product, cleanOptions) || product.imagen_url || '';
    const originalPrice = Number(product.precio) || 0;

    setItems((current) => {
      const existingIndex = current.findIndex(
        (item) => (item.cartKey ?? buildCartKey(item.id, item.opciones)) === cartKey,
      );

      if (existingIndex === -1) {
        return [
          ...current,
          {
            id: product.id,
            nombre: product.nombre,
            precio: unitPrice,
            precio_original: originalPrice,
            imagen_url: imageUrl,
            categoria: product.categoria || '',
            opciones: cleanOptions,
            cartKey,
            cantidad: amount,
          },
        ];
      }

      return current.map((item, index) =>
        index === existingIndex
          ? {
              ...item,
              precio: unitPrice,
              precio_original: originalPrice,
              imagen_url: imageUrl,
              cantidad: Math.min(99, item.cantidad + amount),
            }
          : item,
      );
    });
  }, []);

  const updateQuantity = useCallback((productKey, delta) => {
    setItems((current) =>
      current.map((item) => {
        if (String(item.cartKey ?? item.id) !== String(productKey)) return item;
        const nextQty = Math.max(1, Math.min(99, item.cantidad + delta));
        return { ...item, cantidad: nextQty };
      }),
    );
  }, []);

  const removeItem = useCallback((productKey) => {
    setItems((current) =>
      current.filter((item) => String(item.cartKey ?? item.id) !== String(productKey)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.cantidad, 0),
    [items],
  );

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.precio) || 0) * item.cantidad, 0),
    [items],
  );

  return {
    items,
    totalItems,
    totalPrice,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };
}
