import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import ProductImage from './ProductImage.jsx';
import SelectDropdown from './SelectDropdown.jsx';
import { buildSingleProductWhatsAppUrl, formatPrice, getDiscountPercent, getEffectivePrice, getValidOffer } from '../utils/format.js';
import { getVariantImage, collectVariantImages } from '../utils/variantImage.js';
import { getVariantPrice } from '../utils/variantPrice.js';
import { optimizeCloudinaryUrl } from '../utils/cloudinary.js';

function formatAttributeName(name) {
  return String(name).replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function ProductDetailModal({ product, onClose, onAddToCart }) {
  const attributes = product.atributos && typeof product.atributos === 'object' ? product.atributos : {};
  const optionEntries = Object.entries(attributes);
  const [quantity, setQuantity] = useState(1);
  const [options, setOptions] = useState(() => Object.fromEntries(optionEntries.map(([key, value]) => [key, String(Array.isArray(value) ? value[0] ?? '' : value ?? '')])));
  const whatsappUrl = useMemo(() => buildSingleProductWhatsAppUrl(product, quantity, options), [product, quantity, options]);
  const offerPrice = getValidOffer(product);
  const discountPercent = getDiscountPercent(product);
  const variantImages = collectVariantImages(product);
  const effectiveImage = getVariantImage(product, options) || product.imagen_url;
  const unitPrice = getVariantPrice(product, options);
  const showOfferStrike = Boolean(offerPrice) && unitPrice === getEffectivePrice(product);

  // Atributos que tienen imágenes configuradas: se oculta su dropdown y se
  // muestran miniaturas visuales como selector principal (estilo Amazon).
  const imageAttributeKeys = Object.keys(attributes).filter((key) => {
    const group = product.imagenes_atributos?.[key];
    return group && typeof group === 'object' && Object.values(group).some((url) => Boolean(url));
  });
  const hasNonImageAttributes = Object.keys(attributes).some(
    (key) => !imageAttributeKeys.includes(key),
  );

  useEffect(() => {
    variantImages.forEach((thumb) => {
      const img = new Image();
      img.src = optimizeCloudinaryUrl(thumb.url) || thumb.url;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
      <button type="button" className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} aria-label="Cerrar detalle del producto" />
      <section className="relative z-10 max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"><X className="h-4 w-4" /></button>
        <div className="grid min-w-0 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="relative aspect-square bg-[#F4F4F5] md:aspect-auto md:min-h-[420px]"><ProductImage src={effectiveImage} alt={product.nombre} loading="eager" fetchPriority="high" />{offerPrice && <span className="absolute left-4 top-4 rounded-full bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white">-{discountPercent}%</span>}</div>
            {imageAttributeKeys.length > 0 && (
              <div className="flex flex-col gap-3 px-1">
                {imageAttributeKeys.map((attrKey) => {
                  const values = (Array.isArray(attributes[attrKey]) ? attributes[attrKey] : [attributes[attrKey]])
                    .map(String)
                    .filter((value) => value !== '');
                  const hasOwnImage = (value) => Boolean(product.imagenes_atributos?.[attrKey]?.[value]);
                  const allHaveImages = values.length > 0 && values.every((value) => hasOwnImage(value));
                  const showCover = !allHaveImages;
                  const coverFallbackValue = values.find((value) => !hasOwnImage(value)) ?? null;
                  const activeValue = options[attrKey];
                  return (
                    <div key={attrKey}>
                      <p className="mb-1.5 text-xs font-medium text-gray-700">{formatAttributeName(attrKey)}: <span className="text-[#111827]">{activeValue}</span></p>
                      <div className="flex flex-nowrap items-center gap-2.5 overflow-x-auto p-1" role="group" aria-label={`Seleccionar ${formatAttributeName(attrKey)}`}>
                        {showCover && (
                          <button type="button" onClick={() => { if (coverFallbackValue) setOptions((current) => ({ ...current, [attrKey]: coverFallbackValue })); }} title="Imagen principal" aria-label="Ver imagen principal del producto" aria-pressed={!hasOwnImage(activeValue)} className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${!hasOwnImage(activeValue) ? 'border-brand-lavender' : 'border-gray-200 hover:border-brand-lavender/60'}`}><ProductImage src={product.imagen_url} alt="Imagen principal" iconClassName="h-5 w-5" /></button>
                        )}
                        {values.map((value) => {
                          const url = getVariantImage(product, { [attrKey]: value });
                          const isActive = options[attrKey] === value;
                          return (
                            <button key={`${attrKey}::${value}`} type="button" onClick={() => setOptions((current) => ({ ...current, [attrKey]: value }))} title={value} aria-label={`${formatAttributeName(attrKey)}: ${value}`} aria-pressed={isActive} className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${isActive ? 'border-brand-lavender' : 'border-gray-200 hover:border-brand-lavender/60'}`}><ProductImage src={url} alt={value} iconClassName="h-5 w-5" /></button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="min-w-0 break-words p-5 sm:p-7">
            {product.categoria && <p className="text-xs font-medium uppercase tracking-wider text-gray-500">{product.categoria}</p>}
            <h2 id="product-modal-title" className="mt-2 text-2xl font-semibold tracking-tight">{product.nombre}</h2>
            <div className="mt-3 flex items-baseline gap-2"><p className="text-xl font-semibold">{formatPrice(unitPrice)}</p>{showOfferStrike && <span className="text-sm text-gray-500 line-through">{formatPrice(product.precio)}</span>}</div>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">{product.descripcion || 'Sin descripción disponible.'}</p>
            {hasNonImageAttributes && <div className="mt-5 space-y-3"><h3 className="text-sm font-semibold">Detalles y opciones</h3>{Object.entries(attributes).map(([key, value]) => {
              if (imageAttributeKeys.includes(key)) return null;
              const values = Array.isArray(value) ? value : [value];
              if (values.length > 1) { const label = formatAttributeName(key); return <label key={key} className="block text-xs text-gray-600">{label}<SelectDropdown id={`modal-option-${key}`} label={label} options={values.map((option) => ({ value: String(option), label: String(option) }))} value={options[key] ?? String(values[0])} onChange={(value) => setOptions((current) => ({ ...current, [key]: value }))} className="mt-1.5 w-full" /></label>; }
              return <p key={key} className="text-xs text-gray-600"><span className="font-medium text-[#111827]">{formatAttributeName(key)}:</span> {String(values[0])}</p>;
            })}</div>}
            <div className="mt-6 flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2"><span className="text-sm">Cantidad</span><div className="flex items-center gap-3"><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Reducir cantidad"><Minus className="h-4 w-4" /></button><span className="min-w-5 text-center text-sm">{quantity}</span><button type="button" onClick={() => setQuantity((value) => Math.min(99, value + 1))} aria-label="Aumentar cantidad"><Plus className="h-4 w-4" /></button></div></div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#065F46] px-4 py-3 text-sm font-medium text-white hover:bg-[#047857]"><MessageCircle className="h-4 w-4" />Pedir por WhatsApp</a>}
              <button type="button" onClick={() => { onAddToCart(product, quantity, options); onClose(); }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-3 text-sm font-medium text-white hover:bg-[#1F2937]"><ShoppingBag className="h-4 w-4" />Añadir al carrito</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
