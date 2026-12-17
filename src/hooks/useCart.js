import { useCallback, useEffect, useMemo, useState } from 'react';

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
        imagen_url: typeof item.imagen_url === 'string' ? item.imagen_url : '',
        categoria: typeof item.categoria === 'string' ? item.categoria : '',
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

  const addItem = useCallback((product, quantity = 1) => {
    const amount = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));

    setItems((current) => {
      const existingIndex = current.findIndex(
        (item) => String(item.id) === String(product.id)
      );

      if (existingIndex === -1) {
        return [
          ...current,
          {
            id: product.id,
            nombre: product.nombre,
            precio: Number(product.precio) || 0,
            imagen_url: product.imagen_url || '',
            categoria: product.categoria || '',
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

  const updateQuantity = useCallback((productId, delta) => {
    setItems((current) =>
      current.map((item) => {
        if (String(item.id) !== String(productId)) return item;
        const nextQty = Math.max(1, Math.min(99, item.cantidad + delta));
        return { ...item, cantidad: nextQty };
      })
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((current) =>
      current.filter((item) => String(item.id) !== String(productId))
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
