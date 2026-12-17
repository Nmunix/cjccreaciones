import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import CartDrawer from './components/CartDrawer.jsx';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import { CatalogProvider } from './context/CatalogContext.jsx';
import { ServicesProvider } from './context/ServicesContext.jsx';
import { useCart } from './hooks/useCart.js';
import CatalogPage, { ALL_CATEGORY } from './pages/CatalogPage.jsx';
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const location = useLocation();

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
    setSearchQuery('');
    setSelectedCategory(ALL_CATEGORY);
  }

  function handleAddAndOpenCart(product, quantity) {
    addItem(product, quantity);
    setIsCartOpen(true);
  }

  return (
    <CatalogProvider>
      <ServicesProvider>
      <ScrollToTop />
      <div className="flex min-h-dvh flex-col bg-white text-[#111827]">
        <Header
          totalItems={totalItems}
          onOpenCart={() => setIsCartOpen(true)}
          onLogoClick={handleLogoClick}
        />

        <div key={location.pathname} className="page-transition flex flex-1 flex-col">
          <Routes location={location}>
          <Route
            path="/"
            element={
              <CatalogPage
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onQuickAdd={(product) => addItem(product, 1)}
              />
            }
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
                />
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
      </ServicesProvider>
    </CatalogProvider>
  );
}
