import { ArrowRight, Layers3 } from 'lucide-react';
import { Link } from 'react-router';
import ProductImage from './ProductImage.jsx';

export default function CategoryCard({ category }) {
  const slug = String(category.slug || category.nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return (
    <Link to={`/categoria/${slug}`} className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender">
      <div className="aspect-[4/3] overflow-hidden bg-[#F4F4F5]">
        {category.imagen_url ? (
          <ProductImage src={category.imagen_url} alt={category.nombre} loading="lazy" width={640} className="transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300"><Layers3 className="h-12 w-12" strokeWidth={1.25} /></div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-4">
        <h2 className="min-w-0 break-words text-sm font-medium text-[#111827] sm:text-base">{category.nombre}</h2>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-gray-500 transition-colors group-hover:text-[#111827]">Explorar <ArrowRight className="h-3.5 w-3.5" /></span>
      </div>
    </Link>
  );
}
