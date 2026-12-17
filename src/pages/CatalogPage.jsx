import { useEffect, useMemo } from 'react';
import { Info, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import CatalogFilters from '../components/CatalogFilters.jsx';
import HeroCarousel from '../components/HeroCarousel.jsx';
import ProductCard from '../components/ProductCard.jsx';
import ServicesSection from '../components/ServicesSection.jsx';
import { STORE_CONFIG } from '../config/store.js';
import { useCatalog } from '../context/CatalogContext.jsx';
import { useServices } from '../context/ServicesContext.jsx';
import { normalizeText } from '../utils/format.js';

export const ALL_CATEGORY = 'Todos';

function CatalogSkeleton() {
  return (
    <div
      aria-label="Cargando productos"
      className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-square w-full rounded-xl bg-gray-100" />
          <div className="mt-3 h-2.5 w-16 rounded bg-gray-100" />
          <div className="mt-2 h-4 w-4/5 rounded bg-gray-100" />
          <div className="mt-2 h-4 w-24 rounded bg-gray-100" />
          <div className="mt-3 flex gap-2">
            <div className="h-10 flex-1 rounded-lg bg-gray-100" />
            <div className="h-10 w-10 rounded-lg bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function CatalogPage({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  onQuickAdd,
}) {
  const {
    products,
    featuredProducts,
    categoryNames,
    isLoading,
    errorMessage,
    isDemoMode,
    reload,
  } = useCatalog();
  const { featuredServices, isLoading: isServicesLoading } = useServices();

  const heroSlides = useMemo(
    () => [
      ...featuredProducts.map((product) => ({ ...product, type: 'producto' })),
      ...featuredServices.map((service) => ({ ...service, type: 'servicio' })),
    ],
    [featuredProducts, featuredServices]
  );

  useEffect(() => {
    document.title = `${STORE_CONFIG.name} — Catálogo`;
  }, []);

  const dropdownCategories = useMemo(
    () => [ALL_CATEGORY, ...categoryNames],
    [categoryNames]
  );

  const activeCategory = dropdownCategories.includes(selectedCategory)
    ? selectedCategory
    : ALL_CATEGORY;

  const filteredProducts = useMemo(() => {
    const query = normalizeText(searchQuery);

    return products.filter((product) => {
      const productCategory = product.categoria?.trim() || '';
      const matchesCategory =
        activeCategory === ALL_CATEGORY ||
        normalizeText(productCategory) === normalizeText(activeCategory);

      if (!matchesCategory) return false;
      if (!query) return true;

      return (
        normalizeText(product.nombre).includes(query) ||
        normalizeText(product.descripcion).includes(query)
      );
    });
  }, [products, searchQuery, activeCategory]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || activeCategory !== ALL_CATEGORY;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      {isDemoMode && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-brand-lavender-border bg-brand-lavender-soft px-4 py-3 text-xs leading-relaxed text-gray-600 sm:items-center sm:text-sm"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-brand-lavender sm:mt-0"
            aria-hidden="true"
          />
          <p>
            <span className="font-medium text-[#111827]">
              Vista previa con datos de ejemplo.
            </span>{' '}
            Configura{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#111827] ring-1 ring-gray-200">
              VITE_SUPABASE_URL
            </code>{' '}
            y{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#111827] ring-1 ring-gray-200">
              VITE_SUPABASE_PUBLISHABLE_KEY
            </code>{' '}
            en <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#111827] ring-1 ring-gray-200">.env</code>. También puedes probar el{' '}
            <Link
              to="/admin"
              className="font-medium text-brand-lavender-dark underline underline-offset-2 hover:opacity-80"
            >
              panel de administración
            </Link>
            .
          </p>
        </div>
      )}

      {!isLoading && !isServicesLoading && !errorMessage && <HeroCarousel slides={heroSlides} />}

      <div className="mb-6 max-w-2xl sm:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl">
          Catálogo
        </h1>
      </div>

      <CatalogFilters
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        categories={dropdownCategories}
        selectedCategory={activeCategory}
        onSelectCategory={onSelectCategory}
        resultCount={filteredProducts.length}
        isLoading={isLoading}
      />

      {isLoading ? (
        <CatalogSkeleton />
      ) : errorMessage ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-16 text-center">
          <p className="max-w-md text-sm text-gray-600">{errorMessage}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Reintentar
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-16 text-center">
          <p className="text-sm font-medium text-[#111827]">
            {hasActiveFilters
              ? 'No encontramos productos con esos filtros'
              : 'Aún no hay productos publicados'}
          </p>
          <p className="mt-1 max-w-sm text-sm text-gray-500">
            {hasActiveFilters
              ? 'Prueba con otro término de búsqueda o selecciona otra categoría.'
              : 'Agrega tus primeros productos desde el panel de administración.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory(ALL_CATEGORY);
              }}
              className="mt-5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#111827] transition-colors hover:border-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
            >
              Limpiar filtros
            </button>
          ) : (
            <Link
              to="/admin"
              className="mt-5 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
            >
              Ir al panel de administración
            </Link>
          )}
        </div>
      ) : (
        <section aria-label="Listado de productos">
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickAdd={onQuickAdd}
                isLcpCandidate={heroSlides.length === 0 && index === 0}
              />
            ))}
          </div>
        </section>
      )}

      <ServicesSection />
    </main>
  );
}
