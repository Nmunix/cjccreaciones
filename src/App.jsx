import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import CartDrawer from './components/CartDrawer.jsx';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import { CatalogProvider } from './context/CatalogContext.jsx';
import { ServicesProvider } from './context/ServicesContext.jsx';
import { PromotionsProvider } from './context/PromotionsContext.jsx';
import { useCart } from './hooks/useCart.js';
import CatalogPage from './pages/CatalogPage.jsx';
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage.jsx'));
const ServiceDetailPage = lazy(() => import('./pages/ServiceDetailPage.jsx'));
const CategoryPage = lazy(() => import('./pages/CategoryPage.jsx'));
const PromotionPage = lazy(() => import('./pages/PromotionPage.jsx'));
const SearchResultsPage = lazy(() => import('./pages/SearchResultsPage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

export default function App() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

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
    if (!isCartOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isCartOpen]);

  function handleLogoClick() {
    // The home link itself returns to the root route from any screen.
  }

  function handleSearch(query) {
    navigate(`/buscar?q=${encodeURIComponent(query)}`);
  }

  function handleAddAndOpenCart(product, quantity, options) {
    addItem(product, quantity, options);
    setIsCartOpen(true);
  }

  return (
    <CatalogProvider>
      <ServicesProvider>
      <PromotionsProvider>
      <ScrollToTop />
      <div className="flex min-h-dvh flex-col bg-white text-[#111827]">
        <Header
          totalItems={totalItems}
          onOpenCart={() => setIsCartOpen(true)}
          onLogoClick={handleLogoClick}
          onSearch={handleSearch}
        />

        <div key={location.pathname} className="page-transition flex flex-1 flex-col">
          <Routes location={location}>
          <Route
            path="/"
            element={
              <CatalogPage onAddToCart={handleAddAndOpenCart} />
            }
          />
          <Route
            path="/buscar"
            element={<Suspense fallback={<main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 text-sm text-gray-500">Buscando productos...</main>}><SearchResultsPage onQuickAdd={(product) => addItem(product, 1)} cartItems={items} onUpdateQuantity={updateQuantity} onRemoveItem={removeItem} /></Suspense>}
          />
          <Route
            path="/ofertas"
            element={<Suspense fallback={<main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 text-sm text-gray-500">Cargando ofertas...</main>}><CategoryPage section="ofertas" onQuickAdd={(product) => addItem(product, 1)} cartItems={items} onUpdateQuantity={updateQuantity} onRemoveItem={removeItem} /></Suspense>}
          />
          <Route path="/promocion/:slug" element={<Suspense fallback={<main className="flex-1 px-4 py-16 text-center text-sm text-gray-500">Cargando promoción...</main>}><PromotionPage onQuickAdd={(product) => addItem(product, 1)} cartItems={items} onUpdateQuantity={updateQuantity} onRemoveItem={removeItem} /></Suspense>} />
          <Route
            path="/categoria/:slug"
            element={<Suspense fallback={<main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 text-sm text-gray-500">Cargando categoría...</main>}><CategoryPage onQuickAdd={(product) => addItem(product, 1)} cartItems={items} onUpdateQuantity={updateQuantity} onRemoveItem={removeItem} /></Suspense>}
          />
          <Route
            path="/producto/:slug"
            element={
              <Suspense
                fallback={
                  <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-20">
                    <p className="text-sm text-gray-500">Cargando producto...</p>
                  </main>
                }
              >
                <ProductDetailPage
                  onAddToCart={handleAddAndOpenCart}
                  onQuickAdd={(product) => addItem(product, 1)}
                  cartItems={items}
                  onUpdateQuantity={updateQuantity}
                  onRemoveItem={removeItem}
                />
              </Suspense>
            }
          />
          <Route
            path="/servicio/:slug"
            element={
              <Suspense
                fallback={
                  <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-20">
                    <p className="text-sm text-gray-500">Cargando servicio...</p>
                  </main>
                }
              >
                <ServiceDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/admin"
            element={
              <Suspense
                fallback={
                  <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-20">
                    <p className="text-sm text-gray-500">Cargando panel...</p>
                  </main>
                }
              >
                <AdminPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>

        <Footer />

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
      </PromotionsProvider>
      </ServicesProvider>
    </CatalogProvider>
  );
}
