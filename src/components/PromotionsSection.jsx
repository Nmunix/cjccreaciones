import { useState } from 'react';
import { Flame, Tag } from 'lucide-react';
import { useNavigate } from 'react-router';
import ProductDetailModal from './ProductDetailModal.jsx';
import ProductImage from './ProductImage.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';
import { usePromotions } from '../context/PromotionsContext.jsx';

function categorySlug(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function PromotionsSection({ onAddToCart }) {
  const { promotions, isLoading } = usePromotions();
  const { categories, getProductById } = useCatalog();
  const navigate = useNavigate();
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isOpening, setIsOpening] = useState(false);
  const activePromotions = promotions.filter((promotion) => promotion.activa);

  async function openPromotion(promotion) {
    const type = String(promotion.destino_tipo || '').toLowerCase();
    if (type === 'ofertas') {
      navigate('/ofertas');
    } else if (type === 'categoria') {
      const target = String(promotion.destino_valor || '');
      const category = categories.find((item) => String(item.slug || '').toLowerCase() === target.toLowerCase() || String(item.id) === target || item.nombre.toLowerCase() === target.toLowerCase());
      navigate(`/categoria/${category ? categorySlug(category.slug || category.nombre) : categorySlug(target)}`);
    } else if (type === 'producto') {
      setIsOpening(true);
      const result = await getProductById(promotion.destino_valor);
      setIsOpening(false);
      if (result.data) setSelectedProduct(result.data);
    }
  }

  return (
    <section aria-labelledby="promotions-heading" className="mt-12 sm:mt-16">
      <div className="mb-5 flex items-center gap-2"><Flame className="h-5 w-5 text-[#111827]"/><h2 id="promotions-heading" className="text-xl font-semibold tracking-tight text-[#111827] sm:text-2xl">Promociones y Especiales</h2></div>
      {isLoading ? <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{[0,1].map((item) => <div key={item} className="aspect-[2/1] animate-pulse rounded-2xl bg-gray-100" />)}</div> : activePromotions.length === 0 ? <div className="rounded-2xl border border-dashed border-gray-200 bg-[#F9FAFB] px-5 py-8 text-center text-sm text-gray-500">Próximamente encontrarás promociones y especiales aquí.</div> : <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{activePromotions.map((promotion) => <button key={promotion.id} type="button" onClick={() => openPromotion(promotion)} disabled={isOpening} className="group relative aspect-[2/1] overflow-hidden rounded-2xl bg-[#F4F4F5] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender disabled:opacity-70">
        {promotion.imagen_url ? <ProductImage src={promotion.imagen_url} alt={promotion.titulo} loading="lazy" width={1000} className="transition-transform duration-500 group-hover:scale-[1.03]"/> : <div className="flex h-full items-center justify-center text-gray-300"><Tag className="h-10 w-10"/></div>}
        <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent"/><span className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-3 p-4 text-white sm:p-6"><span className="min-w-0 break-words text-lg font-semibold sm:text-2xl">{promotion.titulo}</span><span className="shrink-0 text-sm font-medium">Explorar →</span></span>
      </button>)}</div>}
      {selectedProduct && <ProductDetailModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={onAddToCart} />}
    </section>
  );
}
