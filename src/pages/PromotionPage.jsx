import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import ProductCard from '../components/ProductCard.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';
import { usePromotions } from '../context/PromotionsContext.jsx';
import { getCategorySlug, slugify } from '../utils/categoryUrl.js';
import { normalizeText } from '../utils/format.js';

export default function PromotionPage({ onQuickAdd, cartItems = [], onUpdateQuantity, onRemoveItem }) {
  const { slug } = useParams();
  const { promotions, isLoading: promotionsLoading } = usePromotions();
  const {
    categories,
    products: catalogProducts,
    getProductById,
    loadOfferProducts,
    loadProductsByCategory,
  } = useCatalog();

  const promotion = promotions.find((item) => item.activa !== false && slugify(item.titulo) === slugify(slug));
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (promotionsLoading) return;
    let active = true;
    setLoading(true);

    let load;
    if (!promotion) {
      load = Promise.resolve({ data: [] });
    } else if (promotion.destino_tipo === 'ofertas') {
      load = loadOfferProducts();
    } else if (promotion.destino_tipo === 'categoria') {
      const target = String(promotion.destino_valor || '').trim();
      const targetSlug = slugify(target);
      const targetText = normalizeText(target);
      const category = categories.find(
        (item) =>
          String(item.id) === target ||
          getCategorySlug(item) === targetSlug ||
          slugify(item.slug) === targetSlug ||
          slugify(item.nombre) === targetSlug ||
          normalizeText(item.nombre) === targetText,
      );
      // Respaldo por nombre de categoría presente en productos activos.
      const fallbackName =
        !category && target
          ? catalogProducts.find(
              (item) =>
                item.categoria &&
                (slugify(item.categoria) === targetSlug ||
                  normalizeText(item.categoria) === targetText),
            )?.categoria || ''
          : '';
      const targetCategoryName = category?.nombre || fallbackName;
      load = targetCategoryName
        ? loadProductsByCategory(targetCategoryName)
        : Promise.resolve({ data: [] });
    } else {
      const ids =
        promotion.producto_ids ||
        (promotion.destino_tipo === 'producto' && promotion.destino_valor
          ? [promotion.destino_valor]
          : []);
      load = Promise.all((ids || []).map((productId) => getProductById(productId))).then((results) => ({
        data: results.map((result) => result.data).filter(Boolean),
      }));
    }

    Promise.resolve(load)
      .then((result) => {
        if (!active) return;
        setProducts(result.data || []);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [promotion, promotionsLoading, getProductById, loadOfferProducts, loadProductsByCategory, categories, catalogProducts]);

  useEffect(() => {
    document.title = `${promotion?.titulo || 'Promoción'} — CJC Creaciones`;
  }, [promotion?.titulo]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <Link to="/" className="text-sm font-medium text-gray-500 hover:text-[#111827]">← Volver al inicio</Link>
      <h1 className="mt-5 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
        {promotion?.titulo || (promotionsLoading ? 'Cargando promoción…' : 'Promoción no encontrada')}
      </h1>
      {loading ? (
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : products.length ? (
        <>
          <p className="mt-2 text-sm text-gray-500 tabular-nums">
            {products.length === 1 ? '1 producto' : `${products.length} productos`}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickAdd={onQuickAdd}
                cartItems={cartItems}
                onUpdateQuantity={onUpdateQuantity}
                onRemoveItem={onRemoveItem}
                linkState={{ promotionTitle: promotion?.titulo, promotionSlug: slug }}
              />
            ))}
          </div>
        </>
      ) : (
        !promotionsLoading && (
          <p className="mt-8 rounded-xl border border-gray-100 bg-[#F9FAFB] px-5 py-12 text-center text-sm text-gray-500">
            Esta promoción no tiene productos disponibles.
          </p>
        )
      )}
    </main>
  );
}
