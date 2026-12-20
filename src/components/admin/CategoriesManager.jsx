import { useState } from 'react';
import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { normalizeText } from '../../utils/format.js';

export default function CategoriesManager({
  categories,
  products,
  isReadOnly,
  onCreate,
  onRename,
  onDelete,
  onFeedback,
}) {
  const [newName, setNewName] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [editingImageUrl, setEditingImageUrl] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  function countProducts(categoryName) {
    const target = normalizeText(categoryName);
    return products.filter((item) => normalizeText(item.categoria) === target).length;
  }

  async function handleCreate(event) {
    event.preventDefault();
    if (!newName.trim()) return;

    setIsCreating(true);
    const result = await onCreate(newName, newImageUrl);
    setIsCreating(false);

    if (result.error) {
      onFeedback('error', result.error);
    } else {
      setNewName('');
      setNewImageUrl('');
      onFeedback('success', `Categoría "${result.data.nombre}" añadida.`);
    }
  }

  async function handleRename(category) {
    setBusyId(category.id);
    const result = await onRename(category, editingName, editingImageUrl);
    setBusyId(null);

    if (result.error) {
      onFeedback('error', result.error);
    } else {
      setEditingId(null);
      setEditingName('');
      onFeedback('success', 'Categoría actualizada.');
    }
  }

  async function handleDelete(category) {
    setBusyId(category.id);
    const result = await onDelete(category);
    setBusyId(null);

    if (result.error) {
      onFeedback('error', result.error);
    } else {
      setConfirmDeleteId(null);
      onFeedback('success', `Categoría "${category.nombre}" eliminada.`);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:p-5"
      >
        <div className="flex-1">
          <label htmlFor="new-category-name" className="sr-only">
            Nombre de la nueva categoría
          </label>
          <input
            id="new-category-name"
            type="text"
            value={newName}
            disabled={isReadOnly || isCreating}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Nueva categoría (ej. Personalizados, Hogar...)"
            className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none disabled:opacity-60"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="new-category-image" className="sr-only">URL de imagen de categoría</label>
          <input id="new-category-image" type="url" value={newImageUrl} disabled={isReadOnly || isCreating} onChange={(event) => setNewImageUrl(event.target.value)} placeholder="URL de imagen (opcional)" className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none disabled:opacity-60" />
        </div>
        <button
          type="submit"
          disabled={isReadOnly || isCreating || !newName.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {isCreating ? 'Añadiendo...' : 'Añadir categoría'}
        </button>
      </form>

      {categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-14 text-center">
          <Tag className="mb-3 h-6 w-6 text-gray-300" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-sm font-medium text-[#111827]">No hay categorías todavía</p>
          <p className="mt-1 text-xs text-gray-500">
            Crea tu primera categoría arriba para organizar tus productos y el filtro.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {categories.map((category) => {
            const linkedCount = countProducts(category.nombre);
            const isEditing = editingId === category.id;
            const isConfirming = confirmDeleteId === category.id;
            const isBusy = busyId === category.id;

            return (
              <li
                key={category.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                {isEditing ? (
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editingName}
                      autoFocus
                      disabled={isBusy}
                      onChange={(event) => setEditingName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          handleRename(category);
                        } else if (event.key === 'Escape') {
                          setEditingId(null);
                        }
                      }}
                      className="w-full max-w-xs rounded-lg border border-brand-lavender bg-white px-3 py-1.5 text-sm text-[#111827] focus:outline-none"
                    />
                    <input type="url" aria-label="URL de portada de categoría" value={editingImageUrl} disabled={isBusy} onChange={(event) => setEditingImageUrl(event.target.value)} placeholder="URL de portada" className="w-full max-w-xs rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-[#111827]" />
                    <button
                      type="button"
                      disabled={isBusy || !editingName.trim()}
                      onClick={() => handleRename(category)}
                      aria-label="Guardar nombre"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#111827] text-white hover:bg-[#1F2937] disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setEditingId(null)}
                      aria-label="Cancelar edición"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#111827]">
                      {category.nombre}
                    </p>
                    <p className="text-xs text-gray-500 tabular-nums">
                      {linkedCount === 1 ? '1 producto' : `${linkedCount} productos`}
                    </p>
                  </div>
                )}

                {!isEditing && !isReadOnly && (
                  <div className="flex items-center gap-1.5">
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <span className="hidden text-xs text-gray-500 sm:inline">
                          {linkedCount > 0 ? '¿Desvincular y eliminar?' : '¿Eliminar?'}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(category)}
                          className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            setEditingId(category.id);
                            setEditingName(category.nombre);
                            setEditingImageUrl(category.imagen_url || '');
                          }}
                          aria-label={`Renombrar ${category.nombre}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:border-brand-lavender hover:text-[#111827]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setConfirmDeleteId(category.id);
                          }}
                          aria-label={`Eliminar ${category.nombre}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
