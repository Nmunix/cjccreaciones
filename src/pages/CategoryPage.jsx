import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router';
import ProductCard from '../components/ProductCard.jsx';
import SelectDropdown from '../components/SelectDropdown.jsx';
import ServicesSection from '../components/ServicesSection.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';

function slugify(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function getAttributeValues(value) {
  const values = Array.isArray(value) ? value : [value];
  return values.filter((item) => item !== null && item !== undefined && String(item).trim() !== '').map(String);
}

export default function CategoryPage({ onQuickAdd, section, cartItems = [], onUpdateQuantity, onRemoveItem }) {
  const { slug } = useParams();
  const { categories, loadProductsByCategory, loadOfferProducts, isLoading: categoriesLoading, isDemoMode } = useCatalog();
  const category = categories.find((item) => slugify(item.slug || item.nombre) === slug);
  const isServices = slug === 'servicios';
  const isOffers = section === 'ofertas' || slug === 'ofertas';
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(!isServices);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({});

  useEffect(() => {
    if ((!category && !isOffers) || isServices) return;
    let active = true;
    setLoadingProducts(true);
    setError('');
    setFilters({});
    const load = isOffers ? loadOfferProducts() : loadProductsByCategory(category.nombre);
    load.then((result) => {
      if (!active) return;
      setProducts(result.data || []);
      setError(result.error || '');
      setLoadingProducts(false);
    });
    return () => { active = false; };
  }, [category?.id, category?.nombre, isServices, isOffers, loadProductsByCategory, loadOfferProducts]);

  const filterDefinitions = useMemo(() => {
    const valuesByKey = new Map();
    for (const product of products) {
      for (const [key, rawValue] of Object.entries(product.atributos || {})) {
        const values = valuesByKey.get(key) || new Set();
        getAttributeValues(rawValue).forEach((value) => values.add(value));
        valuesByKey.set(key, values);
      }
    }
    return [...valuesByKey.entries()].map(([key, values]) => ({ key, values: [...values].sort((a,b) => a.localeCompare(b, 'es')) })).filter((item) => item.values.length > 1);
  }, [products]);

  const visibleProducts = useMemo(() => products.filter((product) => Object.entries(filters).every(([key, selected]) => {
    if (!selected) return true;
    return getAttributeValues(product.atributos?.[key]).includes(selected);
  })), [products, filters]);

  useEffect(() => { document.title = `${isServices ? 'Servicios' : isOffers ? 'Ofertas' : category?.nombre || 'Categoría'} — CJC Creaciones`; }, [category?.nombre, isServices, isOffers]);

  if (categoriesLoading) return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12"><div className="h-8 w-56 animate-pulse rounded bg-gray-100"/><div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">{Array.from({length:8},(_,i)=><div key={i} className="aspect-square animate-pulse rounded-xl bg-gray-100"/>)}</div></main>;
  if (!category && !isServices && !isOffers) return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16"><Link to="/" className="text-sm text-gray-600">← Volver al inicio</Link><h1 className="mt-6 text-2xl font-semibold">Categoría no encontrada</h1></main>;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-gray-500 hover:text-[#111827]"><ArrowLeft className="h-4 w-4"/>Volver al inicio</Link>
      <h1 className="mt-5 break-words text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl">{isServices ? 'Servicios' : isOffers ? 'Ofertas' : category.nombre}</h1>
      {isServices ? <div className="mt-6"><ServicesSection /></div> : <>
        {!isOffers && filterDefinitions.length > 0 && <div className="mt-5 flex flex-wrap gap-3">{filterDefinitions.map(({key, values}) => <label key={key} className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600"><span className="capitalize">{key}</span><SelectDropdown id={`category-filter-${key}`} label={key} options={[{ value: '', label: 'Todos' }, ...values.map((value) => ({ value, label: value }))]} value={filters[key] || ''} onChange={(value) => setFilters((current) => ({ ...current, [key]: value }))} className="min-w-28" /></label>)}</div>}
        {loadingProducts ? <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({length:8},(_,i)=><div key={i} className="animate-pulse"><div className="aspect-square rounded-xl bg-gray-100"/><div className="mt-3 h-4 w-2/3 rounded bg-gray-100"/><div className="mt-2 h-4 w-1/3 rounded bg-gray-100"/></div>)}</div> : error ? <p role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p> : visibleProducts.length ? <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">{visibleProducts.map((product) => { const cartItem = cartItems.find((item) => String(item.id) === String(product.id) && (!item.opciones || !Object.keys(item.opciones).length)); return <ProductCard key={product.id} product={product} onQuickAdd={onQuickAdd} cartItem={cartItem} onUpdateQuantity={onUpdateQuantity} onRemoveItem={onRemoveItem}/>; })}</div> : <p className="mt-8 rounded-xl border border-gray-100 bg-[#F9FAFB] px-5 py-12 text-center text-sm text-gray-500">{isDemoMode ? (isOffers ? 'No hay ofertas activas en este momento.' : 'No hay productos en esta categoría.') : (isOffers ? 'No hay ofertas activas en este momento.' : 'No se encontraron productos en esta categoría.')}</p>}
      </>}
    </main>
  );
}
