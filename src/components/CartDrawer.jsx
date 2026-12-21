import { useEffect } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router';
import { buildWhatsAppUrl, formatPrice } from '../utils/format.js';
import ProductImage from './ProductImage.jsx';
import { getProductPath } from '../utils/productUrl.js';

export default function CartDrawer({
  isOpen,
  items,
  totalItems,
  totalPrice,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const whatsappUrl = buildWhatsAppUrl(items, totalPrice);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-gray-100 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="flex items-baseline gap-2">
            <h2
              id="cart-drawer-title"
              className="text-base font-semibold tracking-tight text-[#111827]"
            >
              Tu carrito
            </h2>
            {totalItems > 0 && (
              <span className="text-xs text-gray-500 tabular-nums">
                ({totalItems === 1 ? '1 artículo' : `${totalItems} artículos`})
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar carrito"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-lavender-soft text-brand-lavender">
              <ShoppingBag className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-[#111827]">
              Tu carrito está vacío
            </p>
            <p className="mt-1 max-w-xs text-sm text-gray-500">
              Añade los productos que te gusten para enviar tu pedido por WhatsApp.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-[#111827] transition-colors hover:border-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
            >
              Explorar catálogo
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-gray-100 overflow-y-auto px-5 sm:px-6">
              {items.map((item) => {
                const lineSubtotal = (Number(item.precio) || 0) * item.cantidad;
                const productPath = getProductPath(item);

                return (
                  <li key={item.cartKey ?? item.id} className="flex gap-4 py-5">
                    <Link
                      to={productPath}
                      onClick={onClose}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-[#F9FAFB]"
                    >
                      <ProductImage
                        src={item.imagen_url}
                        alt={item.nombre}
                        iconClassName="h-5 w-5"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={productPath}
                          onClick={onClose}
                          className="line-clamp-2 text-sm leading-snug font-medium text-[#111827] hover:underline"
                        >
                          {item.nombre}
                        </Link>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartKey ?? item.id)}
                          aria-label={`Eliminar ${item.nombre} del carrito`}
                          className="shrink-0 rounded-md p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>

                      {item.opciones && Object.keys(item.opciones).length > 0 && <p className="mt-1 text-xs text-gray-500">{Object.entries(item.opciones).map(([key, value]) => `${key}: ${value}`).join(' · ')}</p>}
                      <div className="mt-1 flex items-baseline gap-1.5 text-xs tabular-nums"><p className="text-gray-500">{formatPrice(item.precio)} c/u</p>{item.precio_original > item.precio && <span className="text-[10px] text-gray-500 line-through">{formatPrice(item.precio_original)}</span>}</div>

                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="inline-flex items-center rounded-md border border-gray-200 bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartKey ?? item.id, -1)}
                            disabled={item.cantidad <= 1}
                            aria-label={`Restar una unidad de ${item.nombre}`}
                            className="inline-flex h-7 w-7 items-center justify-center text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:text-gray-300 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-inset"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>

                          <span className="min-w-8 text-center text-xs font-medium text-[#111827] tabular-nums">
                            {item.cantidad}
                          </span>

                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartKey ?? item.id, 1)}
                            disabled={item.cantidad >= 99}
                            aria-label={`Sumar una unidad de ${item.nombre}`}
                            className="inline-flex h-7 w-7 items-center justify-center text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:text-gray-300 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-inset"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        <p className="text-sm font-semibold text-[#111827] tabular-nums">
                          {formatPrice(lineSubtotal)}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-gray-100 bg-[#F9FAFB] px-5 py-5 sm:px-6">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">Total</span>
                <span className="text-lg font-semibold text-[#111827] tabular-nums">
                  {formatPrice(totalPrice)}
                </span>
              </div>

              <div className="mb-4 flex items-center justify-between gap-2">
                <p className="text-xs text-gray-500">
                  El pago y la entrega se coordinan por WhatsApp.
                </p>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="shrink-0 text-xs text-gray-500 underline underline-offset-2 transition-colors hover:text-[#111827]"
                >
                  Vaciar
                </button>
              </div>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#065F46] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  Pedir por WhatsApp
                </a>
              ) : (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-center text-xs text-amber-800">
                  Configura un número de WhatsApp válido en{' '}
                  <code className="font-mono">src/config/store.js</code>.
                </p>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
