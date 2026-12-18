import { useState } from 'react';
import { Search, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router';
import BrandLogo from './BrandLogo.jsx';

export default function Header({ totalItems, onOpenCart, onLogoClick, onSearch }) {
  const [query, setQuery] = useState('');
  const badgeText = totalItems > 99 ? '99+' : String(totalItems);

  function submitSearch(event) {
    event.preventDefault();
    if (query.trim()) onSearch?.(query.trim());
  }

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-4 py-2 sm:gap-5 sm:px-6 lg:px-8">
        <Link to="/" onClick={() => { setQuery(''); onLogoClick?.(); }} aria-label="CJC Creaciones — Ir al inicio" className="inline-flex shrink-0 items-center rounded-md py-1 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2">
          <BrandLogo className="h-6 w-auto sm:h-7 md:h-8" />
        </Link>
        <form onSubmit={submitSearch} role="search" className="relative mx-auto flex min-w-0 max-w-2xl flex-1">
          <label htmlFor="global-search" className="sr-only">Buscar productos en toda la tienda</label>
          <input id="global-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar productos…" className="w-full rounded-full border border-gray-200 bg-[#F9FAFB] py-2 pl-4 pr-11 text-sm text-[#111827] placeholder:text-gray-400 outline-none transition focus:border-gray-400 focus:bg-white" />
          <button type="submit" aria-label="Buscar" className="absolute inset-y-0 right-1 my-1 inline-flex w-9 items-center justify-center rounded-full bg-[#111827] text-white hover:bg-[#1F2937]"><Search className="h-4 w-4" /></button>
        </form>
        <button type="button" onClick={onOpenCart} aria-label={totalItems === 1 ? 'Abrir carrito, 1 artículo' : `Abrir carrito, ${totalItems} artículos`} className="relative inline-flex shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-[#111827] transition-colors hover:border-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2">
          <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" /><span className="hidden sm:inline">Carrito</span>
          {totalItems > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111827] px-1.5 text-[11px] font-semibold leading-none text-white tabular-nums">{badgeText}</span>}
        </button>
      </div>
    </header>
  );
}
