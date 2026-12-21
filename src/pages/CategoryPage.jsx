import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router';
import ProductCard from '../components/ProductCard.jsx';
import ServicesSection from '../components/ServicesSection.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';
import {
  getCategoryPath,
  getCategorySlug,
  slugify,
} from '../utils/categoryUrl.js';

export default function CategoryPage({ onQuickAdd, section, cartItems = [], onUpdateQuantity, onRemoveItem }) {
  const { slug } = useParams();
  const {
    categories,
    products: catalogProducts,
    loadProductsByCategory,
    loadOfferProducts,
    isLoading: categoriesLoading,
  } = useCatalog();

  const isServices = slug === 'servicios';
  const isOffers = section === 'ofertas' || slug === 'ofertas';
  const targetSlug = slugify(slug);

  // Busca la categoría por su slug canónico, por el slug de su nombre o por slug
  // directo (tolera slugs de BD con sufijo de id como "papeleria-3").
  const category =
    !isServices && !isOffers
      ? categories.find(
          (item) =>
            getCategorySlug(item) === targetSlug ||
            slugify(item.slug) === targetSlug ||
            slugify(item.nombre) === targetSlug,
        )
      : null;

  // Respaldo: si una categoría existe en productos activos pero no fue dada de
  // alta en la tabla `categorias`, igualmente puede abrirse su página.
  const fallbackCategoryName =
    !isServices && !isOffers && !category
      ? catalogProducts.find(
          (product) =>
            product.categoria &&
            slugify(product.categoria) === targetSlug,
        )?.categoria || ''
      : '';

  const resolvedCategoryName = category?.nombre || fallbackCategoryName || '';
  const categoryPath = category
    ? getCategoryPath(category)
    : fallbackCategoryName
      ? getCategoryPath({ nombre: fallbackCategoryName })
      : '';
  const shouldCanonicalize =
    !isServices &&
    !isOffers &&
    Boolean(categoryPath) &&
    String(slug ?? '') !== categoryPath.slice('/categoria/'.length);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(!isServices);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isServices || (!resolvedCategoryName && !isOffers)) {
      setProducts([]);
      setLoadingProducts(false);
      return undefined;
    }
    let active = true;
    setLoadingProducts(true);
    setError('');
    const load = isOffers ? loadOfferProducts() : loadProductsByCategory(resolvedCategoryName);
    Promise.resolve(load)
      .then((result) => {
        if (!active) return;
        setProducts(result.data || []);
        setError(result.error || '');
        setLoadingProducts(false);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setError('No pudimos cargar los productos. Inténtalo de nuevo.');
        setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, [resolvedCategoryName, isServices, isOffers, loadProductsByCategory, loadOfferProducts]);

  useEffect(() => {
    const label = isServices ? 'Servicios' : isOffers ? 'Ofertas' : resolvedCategoryName || 'Categoría';
    document.title = `${label} — CJC Creaciones`;
  }, [resolvedCategoryName, isServices, isOffers]);

  if (categoriesLoading)
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12">
        <div className="h-8 w-56 animate-pulse rounded bg-gray-100" />
        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      </main>
    );

  if (shouldCanonicalize) return <Navigate to={categoryPath} replace />;

  if (!resolvedCategoryName && !isServices && !isOffers)
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16">
        <Link to="/" className="text-sm text-gray-600">← Volver al inicio</Link>
        <h1 className="mt-6 text-2xl font-semibold">Categoría no encontrada</h1>
      </main>
    );

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-gray-500 hover:text-[#111827]">
        <ArrowLeft className="h-4 w-4" />Volver al inicio
      </Link>
      <h1 className="mt-5 break-words text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl">
        {isServices ? 'Servicios' : isOffers ? 'Ofertas' : resolvedCategoryName}
      </h1>
      {isServices ? (
        <div className="mt-6"><ServicesSection /></div>
      ) : (
        <>
          {loadingProducts ? (
            <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square rounded-xl bg-gray-100" />
                  <div className="mt-3 h-4 w-2/3 rounded bg-gray-100" />
                  <div className="mt-2 h-4 w-1/3 rounded bg-gray-100" />
                </div>
              ))}
            </div>
          ) : error ? (
            <p role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
          ) : products.length ? (
            <>
              <p className="mt-2 text-sm text-gray-500 tabular-nums">
                {products.length === 1 ? '1 producto disponible' : `${products.length} productos disponibles`}
              </p>
              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuickAdd={onQuickAdd}
                    cartItems={cartItems}
                    onUpdateQuantity={onUpdateQuantity}
                    onRemoveItem={onRemoveItem}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="mt-8 rounded-xl border border-gray-100 bg-[#F9FAFB] px-5 py-12 text-center text-sm text-gray-500">
              {isOffers ? 'No hay ofertas activas en este momento.' : 'No se encontraron productos en esta categoría.'}
            </p>
          )}
        </>
      )}
    </main>
  );
}
