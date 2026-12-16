import { useEffect, useRef, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { formatPrice } from '../utils/format.js';
import ProductImage from './ProductImage.jsx';

export default function ProductCard({ product, onSelect, onQuickAdd }) {
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleQuickAdd() {
    onQuickAdd(product);
    setJustAdded(true);

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      setJustAdded(false);
    }, 1100);
  }

  return (
    <article className="group flex h-full flex-col">
      <button
        type="button"
        onClick={() => onSelect(product)}
        aria-label={`Ver detalles de ${product.nombre}`}
        className="block aspect-[4/5] w-full overflow-hidden rounded-xl border border-gray-100 bg-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
      >
        <ProductImage
          src={product.imagen_url}
          alt={product.nombre}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </button>

      <div className="mt-3 flex flex-1 flex-col">
        {product.categoria && (
          <span className="mb-1 text-[11px] font-medium tracking-wider text-gray-400 uppercase">
            {product.categoria}
          </span>
        )}

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="line-clamp-2 rounded-sm text-left text-sm leading-snug font-medium text-[#111827] decoration-gray-300 underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
        >
          {product.nombre}
        </button>

        <p className="mt-1.5 text-sm font-semibold text-[#111827] tabular-nums">
          {formatPrice(product.precio)}
        </p>

        <div className="mt-auto pt-3">
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={`Añadir ${product.nombre} al carrito`}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2 sm:text-sm ${
              justAdded
                ? 'border-[#111827] bg-[#111827] text-white'
                : 'border-gray-200 bg-white text-[#111827] hover:border-[#111827] hover:bg-[#111827] hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
                Añadido
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                Añadir
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
