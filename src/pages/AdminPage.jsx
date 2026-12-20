import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Check,
  Eye,
  EyeOff,
  Info,
  Flame,
  LogOut,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Store,
  Tag,
  Trash2,
} from "lucide-react";
import { Link } from "react-router";
import AdminLogin from "../components/admin/AdminLogin.jsx";
const CategoriesManager = lazy(
  () => import("../components/admin/CategoriesManager.jsx"),
);
const ProductFormModal = lazy(
  () => import("../components/admin/ProductFormModal.jsx"),
);
const PromotionsManager = lazy(
  () => import("../components/admin/PromotionsManager.jsx"),
);
import ServicesManager from "../components/admin/ServicesManager.jsx";
import ProductImage from "../components/ProductImage.jsx";
import { STORE_CONFIG } from "../config/store.js";
import { useCatalog } from "../context/CatalogContext.jsx";
import { useServices } from "../context/ServicesContext.jsx";
import { supabase } from "../lib/supabase.js";
import {
  formatPrice,
  getEffectivePrice,
  getValidOffer,
  normalizeText,
} from "../utils/format.js";
import { getProductPath } from "../utils/productUrl.js";

export default function AdminPage() {
  const {
    adminProducts: products,
    featuredProducts,
    loadAllProducts,
    categories,
    categoryNames,
    isAdminLoading: isLoading,
    schemaWarnings,
    isDemoMode,
    createProduct,
    updateProduct,
    toggleFeatured,
    toggleProductActive,
    deleteProduct,
    createCategory,
    renameCategory,
    deleteCategory,
    uploadProductImage,
    resetDemoData,
  } = useCatalog();
  const {
    services,
    featuredServices,
    isLoading: isServicesLoading,
    error: servicesError,
    missingFeaturedColumn: missingServiceFeaturedColumn,
    createService,
    updateService,
    toggleServiceFeatured,
    toggleServiceActive,
    deleteService,
    reloadServices,
    resetDemoServices,
  } = useServices();

  const [session, setSession] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(!isDemoMode);

  const [activeTab, setActiveTab] = useState("productos");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProduct, setEditingProduct] = useState(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyProductId, setBusyProductId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const feedbackTimerRef = useRef(null);
  const hasLoadedAdminProductsRef = useRef(false);

  useEffect(() => {
    document.title = `Administración — ${STORE_CONFIG.name}`;
  }, []);

  useEffect(() => {
    if (isDemoMode || hasLoadedAdminProductsRef.current) return;
    hasLoadedAdminProductsRef.current = true;
    loadAllProducts();
  }, [isDemoMode, loadAllProducts]);

  useEffect(() => {
    if (isDemoMode || !supabase) return;

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data?.session ?? null);
      setIsCheckingAuth(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession ?? null);
        setIsCheckingAuth(false);
      },
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [isDemoMode]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showFeedback = useCallback((type, text) => {
    setFeedback({ type, text });
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    if (type === "success") {
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
      }, 3500);
    }
  }, []);

  const filteredProducts = useMemo(() => {
    const query = normalizeText(searchQuery);
    if (!query) return products;
    return products.filter(
      (item) =>
        normalizeText(item.nombre).includes(query) ||
        normalizeText(item.categoria).includes(query),
    );
  }, [products, searchQuery]);

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  async function handleSaveProduct(payload) {
    if (editingProduct) {
      const result = await updateProduct(editingProduct.id, payload);
      if (!result.error)
        showFeedback("success", "Producto actualizado correctamente.");
      return result;
    }

    const result = await createProduct(payload);
    if (!result.error) showFeedback("success", "Producto añadido al catálogo.");
    return result;
  }

  async function handleToggleFeatured(product) {
    setBusyProductId(product.id);
    const result = await toggleFeatured(product);
    setBusyProductId(null);

    if (result.error) {
      showFeedback("error", result.error);
    } else {
      showFeedback(
        "success",
        product.destacado
          ? `"${product.nombre}" se quitó del carrusel hero.`
          : `"${product.nombre}" ahora aparece en el carrusel hero.`,
      );
    }
  }

  async function handleDeleteProduct(product) {
    setBusyProductId(product.id);
    const result = await deleteProduct(product.id);
    setBusyProductId(null);

    if (result.error) {
      showFeedback("error", result.error);
    } else {
      setConfirmDeleteId(null);
      showFeedback("success", `"${product.nombre}" fue eliminado.`);
    }
  }

  if (isCheckingAuth) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-20">
        <p className="text-sm text-gray-500">Verificando sesión...</p>
      </main>
    );
  }

  if (!isDemoMode && !session) {
    return <AdminLogin />;
  }

  const hasSchemaWarning =
    !isDemoMode &&
    (schemaWarnings.missingDestacado || schemaWarnings.missingCategoriasTable);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 border-b border-gray-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
            Panel de administración
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestiona productos, servicios, categorías y artículos destacados del
            carrusel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-[#111827] transition-colors hover:border-brand-lavender hover:bg-brand-lavender-soft sm:text-sm"
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            Ver tienda
          </Link>

          {isDemoMode ? (
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                resetDemoServices();
                showFeedback("success", "Datos de ejemplo restaurados.");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-[#F9FAFB] sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restaurar ejemplo
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:text-sm"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Cerrar sesión
            </button>
          )}
        </div>
      </div>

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
              Modo demostración:
            </span>{" "}
            los cambios se guardan solo en este navegador. Al configurar
            Supabase en{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-gray-200">
              .env
            </code>{" "}
            se solicitará inicio de sesión y los cambios se guardarán en tu base
            de datos.
          </p>
        </div>
      )}

      {hasSchemaWarning && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 sm:text-sm"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <p>
            Falta actualizar tu esquema en Supabase (
            {[
              schemaWarnings.missingDestacado &&
                'columna "destacado" en productos',
              schemaWarnings.missingCategoriasTable && 'tabla "categorias"',
            ]
              .filter(Boolean)
              .join(" y ")}
            ). Ejecuta el archivo{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-amber-200">
              supabase/schema.sql
            </code>{" "}
            en el SQL Editor de Supabase y recarga esta página.
          </p>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">Productos</p>
          <p className="mt-1 text-xl font-semibold text-[#111827] tabular-nums sm:text-2xl">
            {products.length}
          </p>
        </div>
        <div className="rounded-xl border border-brand-lavender-border bg-brand-lavender-soft p-4">
          <p className="text-xs text-gray-600">En el carrusel</p>
          <p className="mt-1 text-xl font-semibold text-brand-lavender-dark tabular-nums sm:text-2xl">
            {featuredProducts.length + featuredServices.length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">Categorías</p>
          <p className="mt-1 text-xl font-semibold text-[#111827] tabular-nums sm:text-2xl">
            {categories.length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">Servicios</p>
          <p className="mt-1 text-xl font-semibold text-[#111827] tabular-nums sm:text-2xl">
            {services.length}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mb-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Secciones de administración"
        className="mb-6 flex flex-wrap gap-2 border-b border-gray-100 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "productos"}
          onClick={() => setActiveTab("productos")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "productos"
              ? "bg-[#111827] text-white"
              : "text-gray-600 hover:bg-[#F9FAFB] hover:text-[#111827]"
          }`}
        >
          <Package className="h-4 w-4" aria-hidden="true" />
          Productos
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "categorias"}
          onClick={() => setActiveTab("categorias")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "categorias"
              ? "bg-[#111827] text-white"
              : "text-gray-600 hover:bg-[#F9FAFB] hover:text-[#111827]"
          }`}
        >
          <Tag className="h-4 w-4" aria-hidden="true" />
          Categorías
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "servicios"}
          onClick={() => setActiveTab("servicios")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "servicios"
              ? "bg-[#111827] text-white"
              : "text-gray-600 hover:bg-[#F9FAFB] hover:text-[#111827]"
          }`}
        >
          <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
          Servicios
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "promociones"}
          onClick={() => setActiveTab("promociones")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "promociones"
              ? "bg-[#111827] text-white"
              : "text-gray-600 hover:bg-[#F9FAFB] hover:text-[#111827]"
          }`}
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          Promociones
        </button>
      </div>

      {activeTab === "productos" ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar producto o categoría..."
                aria-label="Buscar producto o categoría"
                className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] py-2.5 pr-4 pl-10 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo producto
            </button>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-gray-100 bg-[#F9FAFB] py-16 text-center text-sm text-gray-500">
              Cargando productos...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-16 text-center">
              <Package
                className="mb-3 h-6 w-6 text-gray-300"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#111827]">
                {searchQuery.trim()
                  ? "No hay coincidencias con tu búsqueda"
                  : "Todavía no has añadido productos"}
              </p>
              {!searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F2937]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Añadir primer producto
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <ul className="divide-y divide-gray-100">
                {filteredProducts.map((product) => {
                  const isBusy = busyProductId === product.id;
                  const isConfirming = confirmDeleteId === product.id;

                  return (
                    <li
                      key={product.id}
                      className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-[#F9FAFB]">
                          <ProductImage
                            src={product.imagen_url}
                            alt={product.nombre}
                            iconClassName="h-4 w-4"
                          />
                        </div>

                        <div className="min-w-0">
                          <Link
                            to={getProductPath(product)}
                            className="block truncate text-sm font-medium text-[#111827] hover:underline"
                          >
                            {product.nombre}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[#111827] tabular-nums">
                              {formatPrice(getEffectivePrice(product))}
                            </span>
                            {getValidOffer(product) && (
                              <span className="text-gray-500 line-through">
                                {formatPrice(product.precio)}
                              </span>
                            )}
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                              {product.categoria || "Sin categoría"}
                            </span>
                            {product.activo === false && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                Desactivado
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={
                            isBusy ||
                            (!isDemoMode && schemaWarnings.missingDestacado)
                          }
                          onClick={() => handleToggleFeatured(product)}
                          aria-pressed={product.destacado}
                          title="Elegir para mostrar en el carrusel hero"
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                            product.destacado
                              ? "border-brand-lavender bg-brand-lavender-soft text-brand-lavender-dark"
                              : "border-gray-200 bg-white text-gray-600 hover:border-brand-lavender hover:text-[#111827]"
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              product.destacado
                                ? "fill-brand-lavender text-brand-lavender"
                                : "text-gray-500"
                            }`}
                            aria-hidden="true"
                          />
                          {product.destacado ? "En hero" : "Hero"}
                        </button>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteProduct(product)}
                              className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyProductId(product.id);
                                const result =
                                  await toggleProductActive(product);
                                setBusyProductId(null);
                                if (result.error)
                                  showFeedback("error", result.error);
                                else
                                  showFeedback(
                                    "success",
                                    product.activo === false
                                      ? "Producto activado."
                                      : "Producto desactivado.",
                                  );
                              }}
                              aria-label={`${product.activo === false ? "Activar" : "Desactivar"} ${product.nombre}`}
                              title={
                                product.activo === false
                                  ? "Activar producto"
                                  : "Desactivar producto"
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-50"
                            >
                              {product.activo === false ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setEditingProduct(product);
                              }}
                              aria-label={`Editar ${product.nombre}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:border-brand-lavender hover:text-[#111827]"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              aria-label={`Eliminar ${product.nombre}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      ) : activeTab === "categorias" ? (
        <Suspense
          fallback={
            <p className="py-8 text-center text-sm text-gray-500">
              Cargando categorías...
            </p>
          }
        >
          <CategoriesManager
            categories={categories}
            products={products}
            isReadOnly={!isDemoMode && schemaWarnings.missingCategoriasTable}
            onCreate={createCategory}
            onRename={renameCategory}
            onDelete={deleteCategory}
            onFeedback={showFeedback}
          />
        </Suspense>
      ) : activeTab === "servicios" ? (
        <ServicesManager
          services={services}
          isLoading={isServicesLoading}
          error={servicesError}
          isReadOnly={!isDemoMode && Boolean(servicesError)}
          missingFeaturedColumn={!isDemoMode && missingServiceFeaturedColumn}
          onReload={reloadServices}
          onCreate={createService}
          onUpdate={updateService}
          onToggleFeatured={toggleServiceFeatured}
          onToggleActive={toggleServiceActive}
          onDelete={deleteService}
          onUploadImage={uploadProductImage}
          onFeedback={showFeedback}
        />
      ) : (
        <Suspense
          fallback={
            <p className="py-8 text-center text-sm text-gray-500">
              Cargando promociones...
            </p>
          }
        >
          <PromotionsManager />
        </Suspense>
      )}

      {editingProduct !== undefined && (
        <Suspense
          fallback={
            <p className="py-4 text-center text-sm text-gray-500">
              Cargando formulario...
            </p>
          }
        >
          <ProductFormModal
            key={editingProduct ? editingProduct.id : "new"}
            initialProduct={editingProduct}
            categoryNames={categoryNames}
            disableFeatured={!isDemoMode && schemaWarnings.missingDestacado}
            onClose={() => setEditingProduct(undefined)}
            onSave={handleSaveProduct}
            onUploadImage={uploadProductImage}
          />
        </Suspense>
      )}
    </main>
  );
}
