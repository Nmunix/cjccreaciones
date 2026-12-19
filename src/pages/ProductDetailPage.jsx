import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import ProductCard from '../components/ProductCard.jsx';
import ProductImage from '../components/ProductImage.jsx';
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

function ProductDetailContent({ product, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);
  const attributes = product.atributos && typeof product.atributos === 'object' ? product.atributos : {};
  const [options, setOptions] = useState(() => Object.fromEntries(Object.entries(attributes).map(([key, value]) => [key, String(Array.isArray(value) ? value[0] ?? '' : value ?? '')])));

  useEffect(() => {
    document.title = `${product.nombre} — ${STORE_CONFIG.name}`;
  }, [product.nombre]);

  const subtotal = getEffectivePrice(product) * quantity;
  const whatsappUrl = buildSingleProductWhatsAppUrl(product, quantity, options);
  const offerPrice = getValidOffer(product);
  const discountPercent = getDiscountPercent(product);

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-8 md:grid-cols-2 lg:gap-14">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-gray-100 bg-[#F9FAFB]">
        <ProductImage
          src={product.imagen_url}
          alt={product.nombre}
          loading="eager"
          iconClassName="h-12 w-12"
        />
        {offerPrice && <span className="absolute left-4 top-4 rounded-full bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white">-{discountPercent}%</span>}
      </div>

      <div className="min-w-0 break-words [overflow-wrap:anywhere] flex flex-col md:sticky md:top-24">
        {product.categoria && (
          <span className="mb-2 text-xs font-medium tracking-wider text-gray-400 uppercase">
            {product.categoria}
          </span>
        )}

        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-[#111827] sm:text-3xl lg:text-4xl">
          {product.nombre}
        </h1>

        <div className="mt-4 flex items-baseline gap-2 tabular-nums">
          <p className="text-2xl font-semibold text-[#111827]">{formatPrice(getEffectivePrice(product))}</p>
          {offerPrice && <span className="text-sm text-gray-400 line-through">{formatPrice(product.precio)}</span>}
        </div>

        <div className="my-6 h-px bg-gray-100" />

        <div className="text-sm leading-relaxed whitespace-pre-line text-gray-600 sm:text-base">
          {product.descripcion?.trim() || 'Sin descripción disponible.'}
        </div>

        {Object.keys(attributes).length > 0 && (
          <section aria-label="Atributos y opciones del producto" className="mt-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#111827]">Detalles y opciones</h2>
            {Object.entries(attributes).map(([key, rawValue]) => {
              const values = Array.isArray(rawValue) ? rawValue : [rawValue];
              const label = String(key).replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
              if (Array.isArray(rawValue) && values.length > 1) {
                return <label key={key} className="block text-xs font-medium text-gray-600">{label}<select value={options[key] ?? String(values[0])} onChange={(event) => setOptions((current) => ({ ...current, [key]: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-[#111827] focus:border-brand-lavender focus:outline-none">{values.map((value) => <option key={String(value)} value={String(value)}>{String(value)}</option>)}</select></label>;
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

            <button
              type="button"
              onClick={() => onAddToCart(product, quantity, options)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#111827] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Añadir al carrito</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage({ onAddToCart, onQuickAdd }) {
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
