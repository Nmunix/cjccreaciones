import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import ProductCard from '../components/ProductCard.jsx';
import ProductDetailModal from '../components/ProductDetailModal.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';

export default function SearchResultsPage({ onQuickAdd, onAddToCart }) {
  const [params] = useSearchParams();
  const query = params.get('q') || '';
  const { searchProducts } = useCatalog();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    let active = true;
    if (!query.trim()) { setProducts([]); setLoading(false); return undefined; }
    setLoading(true);
    setError('');
    const timer = window.setTimeout(() => {
      searchProducts(query).then((result) => {
        if (!active) return;
        setProducts(result.data || []);
        setError(result.error || '');
        setLoading(false);
      });
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, searchProducts]);

  useEffect(() => { document.title = `Buscar: ${query} — CJC Creaciones`; }, [query]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link to="/" className="text-sm font-medium text-gray-500 hover:text-[#111827]">← Inicio</Link>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">Resultados para “{query}”</h1>
      {loading ? <div role="status" aria-label="Buscando productos" className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({length:8},(_,i)=><div key={i} className="animate-pulse"><div className="aspect-square rounded-xl bg-gray-100"/><div className="mt-3 h-4 w-2/3 rounded bg-gray-100"/><div className="mt-2 h-4 w-1/3 rounded bg-gray-100"/></div>)}</div> : error ? <p role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p> : products.length ? <><p className="mt-2 text-sm text-gray-500">{products.length} productos encontrados</p><div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} onQuickAdd={onQuickAdd} onProductSelect={setSelectedProduct}/>)}</div></> : <p className="mt-8 rounded-xl border border-gray-100 bg-[#F9FAFB] px-5 py-12 text-center text-sm text-gray-500">No encontramos productos que coincidan.</p>}
      {selectedProduct && <ProductDetailModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={onAddToCart}/>}
    </main>
  );
}
