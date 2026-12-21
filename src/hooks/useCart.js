import { useCallback, useEffect, useMemo, useState } from 'react';
import { getVariantImage } from '../utils/variantImage.js';
import { getVariantPrice } from '../utils/variantPrice.js';

const STORAGE_KEY = 'cjc_catalog_cart_v1';

function readStoredCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (item) =>
          item &&
          (typeof item.id === 'string' || typeof item.id === 'number') &&
          typeof item.nombre === 'string' &&
          Number.isFinite(Number(item.cantidad)) &&
          Number(item.cantidad) > 0
      )
      .map((item) => ({
        id: item.id,
        nombre: item.nombre,
        precio: Number(item.precio) || 0,
        precio_original: Number(item.precio_original) || Number(item.precio) || 0,
        imagen_url: typeof item.imagen_url === 'string' ? item.imagen_url : '',
        categoria: typeof item.categoria === 'string' ? item.categoria : '',
        opciones: item.opciones && typeof item.opciones === 'object' ? item.opciones : {},
        cartKey: item.cartKey || `${item.id}:${JSON.stringify(item.opciones || {})}`,
        cantidad: Math.min(99, Math.floor(Number(item.cantidad))),
      }));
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

  const addItem = useCallback((product, quantity = 1, opciones = {}) => {
    const amount = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
    const cartKey = `${product.id}:${JSON.stringify(opciones)}`;

    setItems((current) => {
      const existingIndex = current.findIndex((item) => item.cartKey === cartKey);

      if (existingIndex === -1) {
        return [
          ...current,
          {
            id: product.id,
            nombre: product.nombre,
            precio: getVariantPrice(product, opciones),
            precio_original: Number(product.precio) || 0,
            imagen_url: getVariantImage(product, opciones) || product.imagen_url || '',
            categoria: product.categoria || '',
            opciones,
            cartKey,
            cantidad: amount,
          },
        ];
      }

      return current.map((item, index) =>
        index === existingIndex
          ? { ...item, cantidad: Math.min(99, item.cantidad + amount) }
          : item
      );
    });
  }, []);

  const updateQuantity = useCallback((productKey, delta) => {
    setItems((current) =>
      current.map((item) => {
        if (String(item.cartKey ?? item.id) !== String(productKey)) return item;
        const nextQty = Math.max(1, Math.min(99, item.cantidad + delta));
        return { ...item, cantidad: nextQty };
      })
    );
  }, []);

  const removeItem = useCallback((productKey) => {
    setItems((current) =>
      current.filter((item) => String(item.cartKey ?? item.id) !== String(productKey))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.cantidad, 0),
    [items]
  );

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.precio) || 0) * item.cantidad, 0),
    [items]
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
