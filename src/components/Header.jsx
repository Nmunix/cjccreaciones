import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router';
import BrandLogo from './BrandLogo.jsx';

export default function Header({ totalItems, onOpenCart, onLogoClick }) {
  const badgeText = totalItems > 99 ? '99+' : String(totalItems);

  return (
    <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={onLogoClick}
          aria-label="CJC Creaciones — Ir al inicio"
          className="inline-flex shrink-0 items-center rounded-md py-1 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
        >
          <BrandLogo className="h-6 w-auto sm:h-7 md:h-8" />
        </Link>

        <button
          type="button"
          onClick={onOpenCart}
          aria-label={
            totalItems === 1
              ? 'Abrir carrito, 1 artículo'
              : `Abrir carrito, ${totalItems} artículos`
          }
          className="relative inline-flex shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-[#111827] transition-colors hover:border-brand-lavender hover:bg-brand-lavender-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
        >
          <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">Carrito</span>
          {totalItems > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-lavender-dark px-1.5 text-[11px] font-semibold leading-none text-white tabular-nums">
              {badgeText}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
