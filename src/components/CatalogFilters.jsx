import { Search, X } from 'lucide-react';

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
      className="mb-8 space-y-4 sm:mb-10"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar por nombre..."
            aria-label="Buscar productos por nombre"
            className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] py-2.5 pr-9 pl-10 text-sm text-[#111827] placeholder:text-gray-400 transition-colors focus:border-[#111827] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {!isLoading && (
          <p className="text-xs text-gray-500 tabular-nums sm:text-sm">
            {resultCount === 1 ? '1 producto' : `${resultCount} productos`}
          </p>
        )}
      </div>

      {categories.length > 1 && (
        <div
          role="group"
          aria-label="Filtrar por categoría"
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {categories.map((category) => {
            const isActive = selectedCategory === category;

            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectCategory(category)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2 sm:text-sm ${
                  isActive
                    ? 'border-[#111827] bg-[#111827] text-white'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-400 hover:text-[#111827]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
