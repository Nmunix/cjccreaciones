import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import ProductCard from '../components/ProductCard.jsx';
import ProductImage from '../components/ProductImage.jsx';
import SelectDropdown from '../components/SelectDropdown.jsx';
import { STORE_CONFIG } from '../config/store.js';
import { useCatalog } from '../context/CatalogContext.jsx';
import { getProductPath, getProductSlug, getProductPublicToken } from '../utils/productUrl.js';
import { getProductRecommendations } from '../utils/recommendations.js';
import {
  buildSingleProductWhatsAppUrl,
  formatPrice,
  getEffectivePrice,
  getValidOffer,
  getDiscountPercent,
} from '../utils/format.js';
import { getVariantImage, collectVariantImages } from '../utils/variantImage.js';
import { getVariantPrice } from '../utils/variantPrice.js';
import { optimizeCloudinaryUrl } from '../utils/cloudinary.js';

function ProductDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-8 h-4 w-36 rounded bg-gray-100" />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-14">
        <div className="aspect-square w-full rounded-2xl bg-gray-100" />
        <div className="space-y-4 py-2">
          <div className="h-3 w-20 rounded bg-gray-100" />
          <div className="h-8 w-3/4 rounded bg-gray-100" />
          <div className="h-7 w-32 rounded bg-gray-100" />
          <div className="my-6 h-px bg-gray-100" />
          <div className="h-4 w-full rounded bg-gray-100" />
          <div className="h-4 w-5/6 rounded bg-gray-100" />
          <div className="h-4 w-2/3 rounded bg-gray-100" />
        </div>
      </div>
    </div>
  );
}

function formatAttributeName(name) {
  return String(name).replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ProductDetailContent({ product, onAddToCart, cartItems, onUpdateQuantity, onRemoveItem }) {
  const [quantity, setQuantity] = useState(1);
  const attributes = product.atributos && typeof product.atributos === 'object' ? product.atributos : {};
  const [options, setOptions] = useState(() => Object.fromEntries(Object.entries(attributes).map(([key, value]) => [key, String(Array.isArray(value) ? value[0] ?? '' : value ?? '')])));

  const variantImages = collectVariantImages(product);
  const effectiveImage = getVariantImage(product, options) || product.imagen_url;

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
    const urls = [product.imagen_url, ...variantImages.map((thumb) => thumb.url)];
    urls.forEach((url) => {
      if (!url) return;
      const img = new Image();
      img.src = optimizeCloudinaryUrl(url) || url;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  useEffect(() => {
    document.title = `${product.nombre} — ${STORE_CONFIG.name}`;
  }, [product.nombre]);

  const cartItem = cartItems.find((item) => String(item.id) === String(product.id) && JSON.stringify(item.opciones || {}) === JSON.stringify(options));
  const variantUnitPrice = getVariantPrice(product, options);
  const unitPrice = variantUnitPrice;
  const subtotal = unitPrice * quantity;
  const whatsappUrl = buildSingleProductWhatsAppUrl(product, quantity, options);
  const offerPrice = getValidOffer(product);
  const discountPercent = getDiscountPercent(product);
  const showOfferStrike = Boolean(offerPrice) && unitPrice === getEffectivePrice(product);

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-8 md:grid-cols-2 lg:gap-14">
      <div className="flex flex-col gap-3">
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-gray-100 bg-[#F9FAFB]">
          <ProductImage
            src={effectiveImage}
            alt={product.nombre}
            loading="eager"
            iconClassName="h-12 w-12"
          />
          {offerPrice && <span className="absolute left-4 top-4 rounded-full bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white">-{discountPercent}%</span>}
        </div>

        {imageAttributeKeys.length > 0 && (
          <div className="flex flex-col gap-3">
            {imageAttributeKeys.map((attrKey) => {
              const values = (Array.isArray(attributes[attrKey]) ? attributes[attrKey] : [attributes[attrKey]])
                .map(String)
                .filter((value) => value !== '');
              const hasOwnImage = (value) => Boolean(product.imagenes_atributos?.[attrKey]?.[value]);
              const allHaveImages = values.length > 0 && values.every((value) => hasOwnImage(value));
              // Mostrar la portada (imagen_url) como miniatura solo si alguna
              // opción no tiene foto propia (evita duplicar una miniatura sin opción).
              const showCover = !allHaveImages;
              const coverFallbackValue = values.find((value) => !hasOwnImage(value)) ?? null;
              const activeValue = options[attrKey];
              return (
                <div key={attrKey}>
                  <p className="mb-1.5 text-xs font-medium text-gray-700">
                    {formatAttributeName(attrKey)}: <span className="text-[#111827]">{activeValue}</span>
                  </p>
                      <div className="flex flex-nowrap items-center gap-2.5 overflow-x-auto p-1" role="group" aria-label={`Seleccionar ${formatAttributeName(attrKey)}`}>
                    {showCover && (
                      <button
                        type="button"
                        onClick={() => {
                          if (coverFallbackValue) setOptions((current) => ({ ...current, [attrKey]: coverFallbackValue }));
                        }}
                        title="Imagen principal"
                        aria-label="Ver imagen principal del producto"
                        aria-pressed={!hasOwnImage(activeValue)}
                        className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${!hasOwnImage(activeValue) ? 'border-brand-lavender' : 'border-gray-200 hover:border-brand-lavender/60'}`}
                      >
                        <ProductImage src={product.imagen_url} alt="Imagen principal" iconClassName="h-5 w-5" />
                      </button>
                    )}
                    {values.map((value) => {
                      const url = getVariantImage(product, { [attrKey]: value });
                      const isActive = options[attrKey] === value;
                      return (
                        <button
                          key={`${attrKey}::${value}`}
                          type="button"
                          onClick={() => setOptions((current) => ({ ...current, [attrKey]: value }))}
                          title={value}
                          aria-label={`${formatAttributeName(attrKey)}: ${value}`}
                          aria-pressed={isActive}
                          className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${isActive ? 'border-brand-lavender' : 'border-gray-200 hover:border-brand-lavender/60'}`}
                        >
                          <ProductImage src={url} alt={value} iconClassName="h-5 w-5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="min-w-0 break-words [overflow-wrap:anywhere] flex flex-col md:sticky md:top-24">
        {product.categoria && (
          <span className="mb-2 text-xs font-medium tracking-wider text-gray-500 uppercase">
            {product.categoria}
          </span>
        )}

        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-[#111827] sm:text-3xl lg:text-4xl">
          {product.nombre}
        </h1>

        <div className="mt-4 flex items-baseline gap-2 tabular-nums">
          <p className="text-2xl font-semibold text-[#111827]">{formatPrice(unitPrice)}</p>
          {showOfferStrike && <span className="text-sm text-gray-500 line-through">{formatPrice(product.precio)}</span>}
        </div>

        <div className="my-6 h-px bg-gray-100" />

        <div className="text-sm leading-relaxed whitespace-pre-line text-gray-600 sm:text-base">
          {product.descripcion?.trim() || 'Sin descripción disponible.'}
        </div>

        {hasNonImageAttributes && (
          <section aria-label="Atributos y opciones del producto" className="mt-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#111827]">Detalles y opciones</h2>
            {Object.entries(attributes).map(([key, rawValue]) => {
              if (imageAttributeKeys.includes(key)) return null;
              const values = Array.isArray(rawValue) ? rawValue : [rawValue];
              const label = formatAttributeName(key);
              if (Array.isArray(rawValue) && values.length > 1) {
                return <label key={key} className="block text-xs font-medium text-gray-600">{label}<SelectDropdown id={`product-option-${key}`} label={label} options={values.map((value) => ({ value: String(value), label: String(value) }))} value={options[key] ?? String(values[0])} onChange={(value) => setOptions((current) => ({ ...current, [key]: value }))} className="mt-1.5 w-full" /></label>;
              }
              return <p key={key} className="text-xs text-gray-600"><span className="font-medium text-[#111827]">{label}:</span> {String(values[0])}</p>;
            })}
          </section>
        )}

        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-[#F9FAFB] px-4 py-3">
            <span className="text-sm font-medium text-[#111827]">Cantidad</span>

            <div className="inline-flex items-center rounded-lg border border-gray-200 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Disminuir cantidad"
                className="inline-flex h-9 w-9 items-center justify-center text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:text-gray-300 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-inset"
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
                className="inline-flex h-9 w-9 items-center justify-center text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:text-gray-300 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-inset"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#065F46] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>
                  Pedir por WhatsApp
                  {quantity > 1 ? ` · ${formatPrice(subtotal)}` : ''}
                </span>
              </a>
            )}

            {cartItem ? (
              <div className="animate-scale-in inline-flex flex-1 items-center justify-between overflow-hidden rounded-lg border border-gray-200 bg-white text-sm font-medium text-[#111827]">
                <button type="button" onClick={() => cartItem.cantidad <= 1 ? onRemoveItem(cartItem.cartKey) : onUpdateQuantity(cartItem.cartKey, -1)} aria-label={cartItem.cantidad <= 1 ? 'Eliminar del carrito' : 'Restar una unidad'} className="inline-flex h-12 w-12 shrink-0 items-center justify-center hover:bg-gray-50">{cartItem.cantidad <= 1 ? <Trash2 className="h-4 w-4 text-gray-500"/> : <Minus className="h-4 w-4"/>}</button>
                <span className="px-2 text-center">{cartItem.cantidad} en el carrito</span>
                <button type="button" onClick={() => onUpdateQuantity(cartItem.cartKey, 1)} aria-label="Agregar otra unidad" className="inline-flex h-12 w-12 shrink-0 items-center justify-center bg-[#111827] text-white hover:bg-[#1F2937]"><Plus className="h-4 w-4"/></button>
              </div>
            ) : (
              <button type="button" onClick={() => onAddToCart(product, quantity, options)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#111827] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2">
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Añadir al carrito</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage({ onAddToCart, onQuickAdd, cartItems = [], onUpdateQuantity, onRemoveItem }) {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const promotionTitle = location.state?.promotionTitle;
  const { products, isLoading, errorMessage, loadAllProducts, isDemoMode } = useCatalog();
  const didLoadAllRef = useRef(false);
  const [isLoadingAllProducts, setIsLoadingAllProducts] = useState(false);

  useEffect(() => {
    if (isLoading || isDemoMode || didLoadAllRef.current) return;
    didLoadAllRef.current = true;
    setIsLoadingAllProducts(true);
    loadAllProducts().finally(() => setIsLoadingAllProducts(false));
  }, [isLoading, isDemoMode, loadAllProducts]);

  const product = useMemo(
    () => products.find((item) => {
      if (item.activo === false) return false;
      const token = getProductPublicToken(item.id);
      return (
        getProductSlug(item) === slug ||
        String(item.id) === String(slug) ||
        String(slug).endsWith(`-${token}`)
      );
    }),
    [products, slug]
  );

  const relatedProducts = useMemo(
    () => getProductRecommendations(product, products, 4),
    [products, product]
  );

  if (product && slug !== getProductSlug(product)) {
    return <Navigate to={getProductPath(product)} replace />;
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <nav aria-label="Navegación" className="mb-6 sm:mb-8">
        <button
          type="button"
          onClick={() => promotionTitle && window.history.length > 1 ? navigate(-1) : navigate('/')}
          className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-gray-500 transition-colors hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {promotionTitle ? `Volver a Promoción de ${promotionTitle}` : 'Volver al catálogo'}
        </button>
      </nav>

      {isLoading || isLoadingAllProducts ? (
        <ProductDetailSkeleton />
      ) : !product ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-20 text-center">
          <h1 className="text-lg font-semibold text-[#111827]">
            Producto no encontrado
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-gray-500">
            {errorMessage ||
              'Es posible que este producto haya sido eliminado o que el enlace no sea válido.'}
          </p>
          <Link
            to="/"
            className="mt-6 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
          >
            Ver todo el catálogo
          </Link>
        </div>
      ) : (
        <>
          <ProductDetailContent
            key={product.id}
            product={product}
            onAddToCart={onAddToCart}
            cartItems={cartItems}
            onUpdateQuantity={onUpdateQuantity}
            onRemoveItem={onRemoveItem}
          />

          {relatedProducts.length > 0 && (
            <section
              aria-labelledby="related-heading"
              className="mt-16 border-t border-gray-100 pt-12 sm:mt-20 sm:pt-14"
            >
              <h2
                id="related-heading"
                className="mb-6 text-lg font-semibold tracking-tight text-[#111827] sm:mb-8 sm:text-xl"
              >
                También te puede interesar
              </h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
                {relatedProducts.map((item) => (
                  <ProductCard
                    key={item.id}
                    product={item}
                    onQuickAdd={onQuickAdd}
                    cartItems={cartItems}
                    onUpdateQuantity={onUpdateQuantity}
                    onRemoveItem={onRemoveItem}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
