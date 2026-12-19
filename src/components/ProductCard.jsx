import { useEffect, useRef, useState } from 'react';
import { Check, MessageCircle, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { buildSingleProductWhatsAppUrl, formatPrice, getDiscountPercent, getEffectivePrice, getValidOffer } from '../utils/format.js';
import ProductImage from './ProductImage.jsx';
import { getProductPath } from '../utils/productUrl.js';

export default function ProductCard({ product, onQuickAdd, onProductSelect, isLcpCandidate = false }) {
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

  const productPath = getProductPath(product);
  const whatsappUrl = buildSingleProductWhatsAppUrl(product, 1);
  const offerPrice = getValidOffer(product);
  const discountPercent = getDiscountPercent(product);

  return (
    <article className="group flex h-full flex-col">
      <Link
        to={productPath}
        aria-label={`Ver detalles de ${product.nombre}`}
        onClick={onProductSelect ? (event) => { event.preventDefault(); onProductSelect(product); } : undefined}
        className="relative block aspect-square w-full overflow-hidden rounded-xl border border-gray-100 bg-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
      >
        <ProductImage
          src={product.imagen_url}
          alt={product.nombre}
          width={480}
          loading={isLcpCandidate ? 'eager' : 'lazy'}
          fetchPriority={isLcpCandidate ? 'high' : 'auto'}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        {offerPrice && <span className="absolute z-10 m-2 inline-flex rounded-full bg-[#111827] px-2.5 py-1 text-[11px] font-semibold text-white">-{discountPercent}%</span>}
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        {product.categoria && (
          <span className="mb-1 text-[11px] font-medium tracking-wider text-gray-400 uppercase">
            {product.categoria}
          </span>
        )}

        <Link
          to={productPath}
          onClick={onProductSelect ? (event) => { event.preventDefault(); onProductSelect(product); } : undefined}
          className="line-clamp-2 break-words rounded-sm text-left text-sm leading-snug font-medium text-[#111827] decoration-brand-lavender/60 underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
        >
          {product.nombre}
        </Link>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
          <span className="text-sm font-semibold text-[#111827]">{formatPrice(getEffectivePrice(product))}</span>
          {offerPrice && <span className="text-xs text-gray-400 line-through">{formatPrice(product.precio)}</span>}
        </div>

        <div className="mt-auto flex items-center gap-1.5 pt-3 sm:gap-2">
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Pedir ${product.nombre} por WhatsApp`}
              title={justAdded ? `Pedir ${product.nombre} por WhatsApp` : undefined}
              className={`inline-flex h-10 min-w-0 items-center justify-center rounded-lg bg-[#065F46] text-white transition-all hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2 ${justAdded ? 'w-10 shrink-0' : 'flex-1 gap-1.5 px-2 text-center text-[11px] leading-[1.15] font-medium sm:px-3 sm:text-xs'}`}
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              {!justAdded && <span>Pedir por WhatsApp</span>}
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-label="WhatsApp no disponible"
              className={`inline-flex h-10 items-center justify-center rounded-lg bg-gray-200 text-gray-500 ${justAdded ? 'w-10 shrink-0' : 'min-w-0 flex-1 gap-1.5 px-2 text-[11px] font-medium'}`}
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              {!justAdded && <span>Pedir por WhatsApp</span>}
            </button>
          )}

          <button
            type="button"
            onClick={handleQuickAdd}
            title={justAdded ? 'Añadido al carrito' : 'Añadir al carrito'}
            aria-label={
              justAdded
                ? `${product.nombre} añadido al carrito`
                : `Añadir ${product.nombre} al carrito`
            }
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2 ${
              justAdded
                ? 'min-w-0 flex-1 border-[#111827] bg-[#111827] text-white'
                : 'w-10 shrink-0 border-gray-200 bg-white p-0 text-[#111827] hover:border-[#111827] hover:bg-[#111827] hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                <span>Añadido</span>
              </>
            ) : (
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
