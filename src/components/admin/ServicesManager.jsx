import { Suspense, lazy, useMemo, useState } from 'react';
import { AlertCircle, BriefcaseBusiness, Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { formatPrice, normalizeText } from '../../utils/format.js';
import ProductImage from '../ProductImage.jsx';
const ServiceFormModal = lazy(() => import('./ServiceFormModal.jsx'));

export default function ServicesManager({
  services,
  isLoading,
  error,
  isReadOnly,
  missingFeaturedColumn,
  onReload,
  onCreate,
  onUpdate,
  onDelete,
  onToggleFeatured,
  onToggleActive,
  onUploadImage,
  onFeedback,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingService, setEditingService] = useState(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const filteredServices = useMemo(() => {
    const query = normalizeText(searchQuery);
    if (!query) return services;
    return services.filter((service) =>
      [service.nombre, service.descripcion].some((value) => normalizeText(value).includes(query))
    );
  }, [services, searchQuery]);

  async function saveService(payload) {
    const result = editingService
      ? await onUpdate(editingService.id, payload)
      : await onCreate(payload);
    if (!result.error) {
      onFeedback('success', editingService ? 'Servicio actualizado correctamente.' : 'Servicio añadido.');
    }
    return result;
  }

  async function deleteService(service) {
    setBusyId(service.id);
    const result = await onDelete(service.id);
    setBusyId(null);
    if (result.error) onFeedback('error', result.error);
    else {
      setConfirmDeleteId(null);
      onFeedback('success', `Servicio "${service.nombre}" eliminado.`);
    }
  }

  async function toggleFeatured(service) {
    setBusyId(service.id);
    const result = await onToggleFeatured(service);
    setBusyId(null);
    if (result.error) onFeedback('error', result.error);
    else onFeedback('success', service.destacado ? 'Servicio quitado del carrusel.' : 'Servicio añadido al carrusel.');
  }


  async function toggleActive(service) {
    setBusyId(service.id);
    const result = await onToggleActive(service);
    setBusyId(null);
    if (result.error) onFeedback('error', result.error);
    else onFeedback('success', service.activo === false ? 'Servicio activado.' : 'Servicio desactivado.');
  }

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="flex-1">
            <p>{error}</p>
            {error.includes('supabase/schema.sql') && (
              <button type="button" onClick={onReload} className="mt-2 font-medium underline underline-offset-2">Volver a comprobar</button>
            )}
          </div>
        </div>
      )}

      {missingFeaturedColumn && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          Ejecuta <code className="rounded bg-white px-1 py-0.5 font-mono ring-1 ring-amber-200">supabase/schema.sql</code> para habilitar los servicios destacados del carrusel.
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
          <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Buscar servicio..." aria-label="Buscar servicios" className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] py-2.5 pr-4 pl-10 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none" />
        </div>
        <button type="button" disabled={isReadOnly} onClick={() => setEditingService(null)} className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] disabled:opacity-50">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo servicio
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-gray-100 bg-[#F9FAFB] py-16 text-center text-sm text-gray-500">Cargando servicios...</div>
      ) : filteredServices.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-16 text-center">
          <BriefcaseBusiness className="mb-3 h-6 w-6 text-gray-300" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-sm font-medium text-[#111827]">{searchQuery.trim() ? 'No hay coincidencias con tu búsqueda' : 'Aún no has añadido servicios'}</p>
          {!searchQuery.trim() && !isReadOnly && (
            <button type="button" onClick={() => setEditingService(null)} className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F2937]">
              <Plus className="h-4 w-4" aria-hidden="true" /> Añadir primer servicio
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <ul className="divide-y divide-gray-100">
            {filteredServices.map((service) => {
              const busy = busyId === service.id;
              const confirming = confirmDeleteId === service.id;
              return (
                <li key={service.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-[#F9FAFB]">
                      <ProductImage src={service.imagen_url} alt={service.nombre} iconClassName="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#111827]">{service.nombre}</p>
                      <p className="mt-1 line-clamp-2 max-w-2xl text-xs text-gray-500">{service.descripcion || 'Sin descripción'}</p>
                      <p className="mt-1 text-xs font-semibold text-[#111827] tabular-nums">{service.precio === null ? 'Precio por consultar' : formatPrice(service.precio)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {confirming ? (
                      <>
                        <button type="button" disabled={busy} onClick={() => deleteService(service)} className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50">Confirmar</button>
                        <button type="button" disabled={busy} onClick={() => setConfirmDeleteId(null)} className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50">Cancelar</button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isReadOnly || missingFeaturedColumn || busy}
                          onClick={() => toggleFeatured(service)}
                          aria-pressed={service.destacado}
                          title="Mostrar este servicio en el carrusel principal"
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${service.destacado ? 'border-brand-lavender bg-brand-lavender-soft text-brand-lavender-dark' : 'border-gray-200 bg-white text-gray-600 hover:border-brand-lavender hover:text-[#111827]'}`}
                        >
                          <Star className={`h-3.5 w-3.5 ${service.destacado ? 'fill-brand-lavender text-brand-lavender' : 'text-gray-500'}`} aria-hidden="true" />
                          {service.destacado ? 'En hero' : 'Hero'}
                        </button>
                        <button type="button" disabled={isReadOnly || busy} onClick={() => toggleActive(service)} aria-label={`${service.activo === false ? 'Activar' : 'Desactivar'} ${service.nombre}`} title={service.activo === false ? 'Activar servicio' : 'Desactivar servicio'} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-50">{service.activo === false ? <Eye className="h-3.5 w-3.5"/> : <EyeOff className="h-3.5 w-3.5"/>}</button>
                        <button type="button" disabled={isReadOnly} onClick={() => setEditingService(service)} aria-label={`Editar ${service.nombre}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:border-brand-lavender hover:text-[#111827] disabled:opacity-50"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /></button>
                        <button type="button" disabled={isReadOnly} onClick={() => setConfirmDeleteId(service.id)} aria-label={`Eliminar ${service.nombre}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {editingService !== undefined && (
        <Suspense fallback={<p className="py-4 text-center text-sm text-gray-500">Cargando formulario...</p>}>
        <ServiceFormModal
          key={editingService?.id ?? 'new-service'}
          initialService={editingService}
          onClose={() => setEditingService(undefined)}
          onSave={saveService}
          onUploadImage={onUploadImage}
          disableFeatured={missingFeaturedColumn}
        />
        </Suspense>
      )}
    </div>
  );
}
