import { useEffect, useRef, useState } from 'react';
import { Minus, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { buildSingleProductWhatsAppUrl, formatPrice, getDiscountPercent, getEffectivePrice, getValidOffer } from '../utils/format.js';
import ProductImage from './ProductImage.jsx';
import { getProductPath } from '../utils/productUrl.js';

export default function ProductCard({ product, onQuickAdd, onProductSelect, isLcpCandidate = false, linkState, cartItem, cartItems = [], onUpdateQuantity, onRemoveItem }) {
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

  const resolvedCartItems = cartItems.filter((item) => String(item.id) === String(product.id));
  const resolvedCartItem = cartItem || resolvedCartItems[0];
  const cartQuantity = resolvedCartItems.length ? resolvedCartItems.reduce((sum, item) => sum + item.cantidad, 0) : (cartItem?.cantidad || 0);
  const hasCartControls = Boolean(cartQuantity > 0 && onUpdateQuantity && onRemoveItem);
  const productPath = getProductPath(product);
  const whatsappUrl = buildSingleProductWhatsAppUrl(product, 1);
  const offerPrice = getValidOffer(product);
  const discountPercent = getDiscountPercent(product);

  return (
    <article className="group flex h-full flex-col">
      <Link
        to={productPath}
        state={linkState}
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
          state={linkState}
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
              className={`inline-flex h-10 items-center justify-center overflow-hidden rounded-lg bg-[#065F46] text-white transition-all duration-300 hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2 ${hasCartControls ? 'w-10 shrink-0' : 'min-w-0 flex-1 gap-1.5 px-2 text-center text-[11px] font-medium sm:px-3 sm:text-xs'}`}
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              {!hasCartControls && <span className="truncate">Pedir por WhatsApp</span>}
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-label="WhatsApp no disponible"
              className={`inline-flex h-10 items-center justify-center overflow-hidden rounded-lg bg-gray-200 text-gray-500 ${hasCartControls ? 'w-10 shrink-0' : 'min-w-0 flex-1 gap-1.5 px-2 text-[11px] font-medium'}`}
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              {!hasCartControls && <span>Pedir por WhatsApp</span>}
            </button>
          )}

          {hasCartControls ? (
            <div key="cart-controls" className="animate-scale-in flex h-10 min-w-0 flex-1 items-center justify-between overflow-hidden rounded-lg border border-gray-200 bg-white text-xs font-medium text-[#111827]">
              <button type="button" onClick={() => { const target = resolvedCartItems[resolvedCartItems.length - 1] || resolvedCartItem; cartQuantity <= 1 ? onRemoveItem(target.cartKey) : onUpdateQuantity(target.cartKey, -1); }} aria-label={cartQuantity <= 1 ? `Eliminar ${product.nombre} del carrito` : `Restar una unidad de ${product.nombre}`} className="inline-flex h-full w-9 shrink-0 items-center justify-center hover:bg-gray-50">{cartQuantity <= 1 ? <Trash2 className="h-4 w-4 text-gray-500"/> : <Minus className="h-4 w-4"/>}</button>
              <span className="min-w-0 truncate px-1 text-center">{cartQuantity} en el carrito</span>
              <button type="button" onClick={() => { const target = resolvedCartItems[resolvedCartItems.length - 1] || resolvedCartItem; onUpdateQuantity(target.cartKey, 1); }} aria-label={`Agregar otra unidad de ${product.nombre}`} className="inline-flex h-full w-9 shrink-0 items-center justify-center bg-[#111827] text-white hover:bg-[#1F2937]"><Plus className="h-4 w-4"/></button>
            </div>
          ) : (
            <button type="button" onClick={handleQuickAdd} title="Añadir al carrito" aria-label={`Añadir ${product.nombre} al carrito`} className={`inline-flex h-10 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white text-[#111827] transition-all duration-300 hover:border-[#111827] hover:bg-[#111827] hover:text-white ${justAdded ? 'w-10 shrink-0' : 'w-10 shrink-0'}`}><Plus className="h-4 w-4" strokeWidth={2}/></button>
          )}
        </div>
      </div>
    </article>
  );
}
