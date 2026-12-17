import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { formatPrice } from '../utils/format.js';
import ProductImage from './ProductImage.jsx';

export default function ProductModal({ product, onClose, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const subtotal = (Number(product.precio) || 0) * quantity;

  function handleAdd() {
    onAddToCart(product, quantity);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-scale-in relative z-10 max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-gray-100 bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista detallada"
          className="absolute top-3.5 right-3.5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/90 text-gray-600 backdrop-blur-sm transition-colors hover:border-gray-300 hover:bg-white hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="aspect-square bg-[#F9FAFB] md:aspect-[4/5]">
            <ProductImage
              src={product.imagen_url}
              alt={product.nombre}
              loading="eager"
              iconClassName="h-10 w-10"
            />
          </div>

          <div className="flex flex-col p-6 sm:p-8">
            {product.categoria && (
              <span className="mb-2 text-xs font-medium tracking-wider text-gray-400 uppercase">
                {product.categoria}
              </span>
            )}

            <h2
              id="product-modal-title"
              className="pr-8 text-xl leading-tight font-semibold tracking-tight text-[#111827] sm:text-2xl"
            >
              {product.nombre}
            </h2>

            <p className="mt-3 text-lg font-semibold text-[#111827] tabular-nums sm:text-xl">
              {formatPrice(product.precio)}
            </p>

            <div className="my-5 h-px bg-gray-100" />

            <p className="text-sm leading-relaxed whitespace-pre-line text-gray-600">
              {product.descripcion?.trim() || 'Sin descripción disponible.'}
            </p>

            <div className="mt-auto pt-8">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-medium text-[#111827]">Cantidad</span>

                <div className="inline-flex items-center rounded-lg border border-gray-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Disminuir cantidad"
                    className="inline-flex h-9 w-9 items-center justify-center text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:text-gray-300 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-inset"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <span
                    className="min-w-10 text-center text-sm font-medium text-[#111827] tabular-nums"
                    aria-live="polite"
                  >
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    disabled={quantity >= 99}
                    aria-label="Aumentar cantidad"
                    className="inline-flex h-9 w-9 items-center justify-center text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:text-gray-300 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-inset"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Añadir al carrito
                  {quantity > 1 ? ` · ${formatPrice(subtotal)}` : ''}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
