import { useMemo, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import ProductImage from './ProductImage.jsx';
import SelectDropdown from './SelectDropdown.jsx';
import { buildSingleProductWhatsAppUrl, formatPrice, getDiscountPercent, getEffectivePrice, getValidOffer } from '../utils/format.js';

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

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
      <button type="button" className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} aria-label="Cerrar detalle del producto" />
      <section className="relative z-10 max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"><X className="h-4 w-4" /></button>
        <div className="grid min-w-0 md:grid-cols-2">
          <div className="relative aspect-square bg-[#F4F4F5] md:aspect-auto md:min-h-[420px]"><ProductImage src={product.imagen_url} alt={product.nombre} loading="eager" fetchPriority="high" />{offerPrice && <span className="absolute left-4 top-4 rounded-full bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white">-{discountPercent}%</span>}</div>
          <div className="min-w-0 break-words p-5 sm:p-7">
            {product.categoria && <p className="text-xs font-medium uppercase tracking-wider text-gray-400">{product.categoria}</p>}
            <h2 id="product-modal-title" className="mt-2 text-2xl font-semibold tracking-tight">{product.nombre}</h2>
            <div className="mt-3 flex items-baseline gap-2"><p className="text-xl font-semibold">{formatPrice(getEffectivePrice(product))}</p>{offerPrice && <span className="text-sm text-gray-400 line-through">{formatPrice(product.precio)}</span>}</div>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">{product.descripcion || 'Sin descripción disponible.'}</p>
            {Object.keys(attributes).length > 0 && <div className="mt-5 space-y-3"><h3 className="text-sm font-semibold">Detalles y opciones</h3>{Object.entries(attributes).map(([key, value]) => {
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
