import { useEffect, useMemo, useState } from 'react';
import { Info, RefreshCw } from 'lucide-react';
import CartDrawer from './components/CartDrawer.jsx';
import CatalogFilters from './components/CatalogFilters.jsx';
import Header from './components/Header.jsx';
import ProductCard from './components/ProductCard.jsx';
import ProductModal from './components/ProductModal.jsx';
import { STORE_CONFIG } from './config/store.js';
import { DEMO_PRODUCTS } from './data/demoProducts.js';
import { useCart } from './hooks/useCart.js';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import { normalizeText } from './utils/format.js';

const ALL_CATEGORY = 'Todos';

function CatalogSkeleton() {
  return (
    <div
      aria-label="Cargando productos"
      className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-[4/5] w-full rounded-xl bg-gray-100" />
          <div className="mt-3 h-2.5 w-16 rounded bg-gray-100" />
          <div className="mt-2 h-4 w-4/5 rounded bg-gray-100" />
          <div className="mt-2 h-4 w-24 rounded bg-gray-100" />
          <div className="mt-3 h-9 w-full rounded-lg bg-gray-100" />
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [products, setProducts] = useState(() =>
    isSupabaseConfigured ? [] : DEMO_PRODUCTS
  );
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const {
    items,
    totalItems,
    totalPrice,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;

    async function fetchProducts() {
      setIsLoading(true);
      setErrorMessage('');

      const { data, error } = await supabase
        .from('productos')
        .select('id, nombre, precio, descripcion, categoria, imagen_url')
        .order('nombre', { ascending: true });

      if (cancelled) return;

      if (error) {
        setErrorMessage(
          'No pudimos cargar el catálogo desde Supabase. Verifica tu conexión y las políticas de lectura de la tabla "productos".'
        );
        setProducts([]);
      } else {
        setProducts(Array.isArray(data) ? data : []);
      }

      setIsLoading(false);
    }

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const isOverlayOpen = Boolean(selectedProduct) || isCartOpen;

  useEffect(() => {
    if (!isOverlayOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOverlayOpen]);

  const categories = useMemo(() => {
    const unique = new Set();

    for (const product of products) {
      const value = product.categoria?.trim();
      if (value) unique.add(value);
    }

    return [
      ALL_CATEGORY,
      ...Array.from(unique).sort((a, b) => a.localeCompare(b, 'es')),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = normalizeText(searchQuery);

    return products.filter((product) => {
      const productCategory = product.categoria?.trim() || '';
      const matchesCategory =
        selectedCategory === ALL_CATEGORY || productCategory === selectedCategory;

      if (!matchesCategory) return false;
      if (!query) return true;

      return normalizeText(product.nombre).includes(query);
    });
  }, [products, searchQuery, selectedCategory]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== ALL_CATEGORY;

  function handleResetHome() {
    setSearchQuery('');
    setSelectedCategory(ALL_CATEGORY);
    setSelectedProduct(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenCart() {
    setSelectedProduct(null);
    setIsCartOpen(true);
  }

  function handleAddFromModal(product, quantity) {
    addItem(product, quantity);
    setSelectedProduct(null);
    setIsCartOpen(true);
  }

  function handleRetry() {
    setReloadKey((count) => count + 1);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#111827]">
      <Header
        totalItems={totalItems}
        onOpenCart={handleOpenCart}
        onResetHome={handleResetHome}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8 max-w-2xl sm:mb-10">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl">
            Catálogo
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-500 sm:text-base">
            {STORE_CONFIG.subtitle}
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div
            role="status"
            className="mb-8 flex items-start gap-2.5 rounded-xl border border-gray-200 bg-[#F9FAFB] px-4 py-3 text-xs leading-relaxed text-gray-600 sm:items-center sm:text-sm"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gray-400 sm:mt-0" aria-hidden="true" />
            <p>
              <span className="font-medium text-[#111827]">Vista previa con datos de ejemplo.</span>{' '}
              Configura <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#111827] ring-1 ring-gray-200">VITE_SUPABASE_URL</code> y{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#111827] ring-1 ring-gray-200">VITE_SUPABASE_ANON_KEY</code> en tu archivo{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#111827] ring-1 ring-gray-200">.env</code> para cargar tus productos desde Supabase.
            </p>
          </div>
        )}

        <CatalogFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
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
              onClick={handleRetry}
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
                : 'Agrega registros en la tabla "productos" de tu proyecto en Supabase.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory(ALL_CATEGORY);
                }}
                className="mt-5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#111827] transition-colors hover:border-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <section aria-label="Listado de productos">
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={(item) => setSelectedProduct(item)}
                  onQuickAdd={(item) => addItem(item, 1)}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-gray-400 sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {STORE_CONFIG.name}
          </p>
          <p>Pedidos directos vía WhatsApp</p>
        </div>
      </footer>

      {selectedProduct && (
        <ProductModal
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddFromModal}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        items={items}
        totalItems={totalItems}
        totalPrice={totalPrice}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
      />
    </div>
  );
}
