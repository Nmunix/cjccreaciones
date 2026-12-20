import { useEffect, useRef, useState } from 'react';
import { Search, ShoppingBag, X } from 'lucide-react';
import { Link } from 'react-router';
import BrandLogo from './BrandLogo.jsx';

export default function Header({ totalItems, onOpenCart, onLogoClick, onSearch }) {
  const [query, setQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const inputRef = useRef(null);
  const badgeText = totalItems > 99 ? '99+' : String(totalItems);

  useEffect(() => {
    if (mobileSearchOpen) inputRef.current?.focus();
  }, [mobileSearchOpen]);

  function submitSearch(event) {
    event.preventDefault();
    if (query.trim()) {
      onSearch?.(query.trim());
      setMobileSearchOpen(false);
    }
  }

  function searchForm(inputId, className = '') {
    return (
      <form onSubmit={submitSearch} role="search" className={`relative mx-auto flex min-w-0 max-w-2xl flex-1 ${className}`}>
        <label htmlFor={inputId} className="sr-only">Buscar productos en toda la tienda</label>
        <input ref={inputRef} id={inputId} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar productos…" className="w-full rounded-full border border-gray-200 bg-[#F9FAFB] py-2 pl-4 pr-11 text-sm text-[#111827] placeholder:text-gray-500 outline-none transition focus:border-gray-400 focus:bg-white" />
        <button type="submit" aria-label="Buscar" className="absolute inset-y-0 right-1 my-1 inline-flex w-9 items-center justify-center rounded-full bg-[#111827] text-white hover:bg-[#1F2937]"><Search className="h-4 w-4" /></button>
      </form>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-4 py-2 sm:gap-5 sm:px-6 lg:px-8">
        {!mobileSearchOpen && (
          <Link to="/" onClick={() => { setQuery(''); onLogoClick?.(); }} aria-label="CJC Creaciones — Ir al inicio" className="inline-flex shrink-0 items-center rounded-md py-1 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2">
            <BrandLogo className="h-6 w-auto sm:h-7 md:h-8" />
          </Link>
        )}
        {searchForm('desktop-global-search', 'hidden md:flex')}
        {mobileSearchOpen && searchForm('mobile-global-search', 'flex md:hidden')}
        {!mobileSearchOpen && <button type="button" onClick={() => setMobileSearchOpen(true)} aria-label="Abrir búsqueda" className="ml-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-[#111827] md:hidden"><Search className="h-4 w-4" /></button>}
        {mobileSearchOpen && <button type="button" onClick={() => setMobileSearchOpen(false)} aria-label="Cerrar búsqueda" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 md:hidden"><X className="h-4 w-4" /></button>}
        <button type="button" onClick={onOpenCart} aria-label={totalItems === 1 ? 'Abrir carrito, 1 artículo' : `Abrir carrito, ${totalItems} artículos`} className="relative inline-flex shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-[#111827] transition-colors hover:border-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2">
          <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" /><span className="hidden sm:inline">Carrito</span>
          {totalItems > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-lavender px-1.5 text-[11px] font-semibold leading-none text-white tabular-nums">{badgeText}</span>}
        </button>
      </div>
    </header>
  );
}
