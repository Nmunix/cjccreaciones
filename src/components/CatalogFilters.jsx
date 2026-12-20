import { Search, X } from 'lucide-react';
import SelectDropdown from './SelectDropdown.jsx';

export default function CatalogFilters({
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  resultCount,
  isLoading,
}) {
  return (
    <section
      aria-label="Búsqueda y filtros del catálogo"
      className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex w-full flex-col gap-3 sm:max-w-xl sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-500"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar por nombre o descripción..."
            aria-label="Buscar productos por nombre o descripción"
            className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] py-2.5 pr-9 pl-10 text-sm text-[#111827] placeholder:text-gray-500 transition-colors focus:border-brand-lavender focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <SelectDropdown
          id="category-filter"
          label="Filtrar por categoría"
          options={categories.map((category) => ({
            value: category,
            label: category === 'Todos' ? 'Todas las categorías' : category,
          }))}
          value={selectedCategory}
          onChange={onSelectCategory}
          disabled={isLoading && categories.length <= 1}
          className="w-full sm:w-56"
        />
      </div>

      {!isLoading && (
        <p className="shrink-0 text-xs text-gray-500 tabular-nums sm:text-sm">
          {resultCount === 1 ? '1 producto' : `${resultCount} productos`}
        </p>
      )}
    </section>
  );
}
