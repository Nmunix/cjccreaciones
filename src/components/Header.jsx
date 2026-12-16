import { ShoppingBag } from 'lucide-react';
import { STORE_CONFIG } from '../config/store.js';

export default function Header({ totalItems, onOpenCart, onResetHome }) {
  const badgeText = totalItems > 99 ? '99+' : String(totalItems);

  return (
    <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onResetHome}
          className="rounded-md text-left text-base font-semibold tracking-tight text-[#111827] transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2 sm:text-lg"
        >
          {STORE_CONFIG.name}
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          aria-label={
            totalItems === 1
              ? 'Abrir carrito, 1 artículo'
              : `Abrir carrito, ${totalItems} artículos`
          }
          className="relative inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-[#111827] transition-colors hover:border-gray-300 hover:bg-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
        >
          <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">Carrito</span>
          {totalItems > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111827] px-1.5 text-[11px] font-semibold leading-none text-white tabular-nums">
              {badgeText}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
