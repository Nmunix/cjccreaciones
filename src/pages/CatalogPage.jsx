import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import CategoryCard from '../components/CategoryCard.jsx';
import HeroCarousel from '../components/HeroCarousel.jsx';
import PromotionsSection from '../components/PromotionsSection.jsx';
import { STORE_CONFIG } from '../config/store.js';
import { useCatalog } from '../context/CatalogContext.jsx';
import { useServices } from '../context/ServicesContext.jsx';
import { usePromotions } from '../context/PromotionsContext.jsx';

export const ALL_CATEGORY = 'Todos';

export default function CatalogPage({ onAddToCart }) {
  const { products, featuredProducts, categories, isLoading } = useCatalog();
  const { services, featuredServices, isLoading: servicesLoading } = useServices();
  const { promotions } = usePromotions();

  const categoryCards = useMemo(() => {
    const list = categories.map((category) => ({
      ...category,
      slug: category.nombre.toLowerCase() === 'servicios' ? 'servicios' : category.slug || '',
      imagen_url: category.imagen_url || (category.nombre.toLowerCase() === 'servicios' ? services[0]?.imagen_url : products.find((product) => product.categoria === category.nombre)?.imagen_url) || '',
    }));
    if (!list.some((category) => category.nombre.toLowerCase() === 'servicios')) {
      list.push({ id: 'services', nombre: 'Servicios', slug: 'servicios', imagen_url: services[0]?.imagen_url || featuredServices[0]?.imagen_url || '' });
    }
    const offerPromotion = promotions.find((promotion) => promotion.activa && String(promotion.destino_tipo).toLowerCase() === 'ofertas');
    if (!list.some((category) => category.slug === 'ofertas')) {
      list.push({ id: 'offers', nombre: 'Ofertas 🔥', slug: 'ofertas', imagen_url: offerPromotion?.imagen_url || '' });
    }
    return list;
  }, [categories, products, featuredServices, services, promotions]);

  useEffect(() => { document.title = `${STORE_CONFIG.name} — Inicio`; }, []);

  const slides = useMemo(() => [
    ...featuredProducts.map((product) => ({ ...product, type: 'producto' })),
    ...featuredServices.map((service) => ({ ...service, type: 'servicio' })),
  ], [featuredProducts, featuredServices]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      {!isLoading && !servicesLoading && <HeroCarousel slides={slides} />}
      <section aria-labelledby="categories-heading" className="mt-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><p className="text-xs font-medium uppercase tracking-[0.14em] text-gray-400">Encuentra lo que buscas</p><h1 id="categories-heading" className="mt-1 text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl">Comprar por categoría</h1></div>
          <Link to="/categoria/servicios" className="hidden text-sm text-gray-500 hover:text-[#111827] sm:inline">Ver servicios →</Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="aspect-[4/3] animate-pulse rounded-2xl bg-gray-100" />)}</div>
        ) : categoryCards.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">{categoryCards.map((category) => <CategoryCard key={category.id} category={category} />)}</div>
        ) : (
          <div className="rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-12 text-center text-sm text-gray-500">Aún no hay categorías disponibles.</div>
        )}
      </section>
      <PromotionsSection onAddToCart={onAddToCart} />
    </main>
  );
}
