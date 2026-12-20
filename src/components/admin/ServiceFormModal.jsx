import { useEffect, useState } from 'react';
import { Star, Upload, X } from 'lucide-react';
import ProductImage from '../ProductImage.jsx';
import { STORE_CONFIG } from '../../config/store.js';

export default function ServiceFormModal({ initialService, onClose, onSave, onUploadImage, disableFeatured = false }) {
  const [nombre, setNombre] = useState(initialService?.nombre ?? '');
  const [precio, setPrecio] = useState(initialService?.precio == null ? '' : String(initialService.precio));
  const [descripcion, setDescripcion] = useState(initialService?.descripcion ?? '');
  const [imagenUrl, setImagenUrl] = useState(initialService?.imagen_url ?? '');
  const [destacado, setDestacado] = useState(Boolean(initialService?.destacado));
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const isEditing = Boolean(initialService);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleEscape(event) {
      if (event.key === 'Escape' && !isSaving) onClose();
    }
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isSaving, onClose]);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setIsUploading(true);
    const result = await onUploadImage(file);
    setIsUploading(false);
    if (result.error) setError(result.error);
    else if (result.url) setImagenUrl(result.url);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    const result = await onSave({ nombre, precio, descripcion, imagen_url: imagenUrl, destacado, activo: initialService?.activo !== false });
    setIsSaving(false);
    if (result?.error) setError(result.error);
    else onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="service-form-title">
      <div className="animate-fade-in fixed inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => !isSaving && onClose()} aria-hidden="true" />
      <div className="animate-scale-in relative z-10 flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
          <h2 id="service-form-title" className="text-base font-semibold tracking-tight text-[#111827]">
            {isEditing ? 'Editar servicio' : 'Nuevo servicio'}
          </h2>
          <button type="button" onClick={onClose} disabled={isSaving} aria-label="Cerrar formulario" className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#111827]">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="aspect-square w-28 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[#F9FAFB]">
              <ProductImage src={imagenUrl} alt={nombre || 'Vista previa del servicio'} iconClassName="h-6 w-6" />
            </div>
            <div className="flex-1 space-y-2.5">
              <label htmlFor="service-image-url" className="block text-xs font-medium text-gray-700">Imagen del servicio (URL o subir a Cloudinary)</label>
              <input id="service-image-url" type="url" value={imagenUrl} onChange={(event) => setImagenUrl(event.target.value)} placeholder="https://.../imagen.jpg" className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3 py-2 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none" />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-brand-lavender hover:bg-brand-lavender-soft">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isUploading ? 'Subiendo imagen...' : 'Subir imagen'}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={isUploading || isSaving} onChange={handleFileChange} className="sr-only" />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="service-name" className="mb-1.5 block text-xs font-medium text-gray-700">Nombre *</label>
            <input id="service-name" type="text" required maxLength={120} value={nombre} onChange={(event) => setNombre(event.target.value)} placeholder="Ej. Personalización" className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none" />
          </div>

          <div>
            <label htmlFor="service-price" className="mb-1.5 block text-xs font-medium text-gray-700">Precio ({STORE_CONFIG.currencySymbol}) <span className="font-normal text-gray-500">· opcional</span></label>
            <input id="service-price" type="number" min="0" step="0.01" value={precio} onChange={(event) => setPrecio(event.target.value)} placeholder="Dejar vacío para consultar" className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] tabular-nums placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none" />
          </div>

          <div>
            <label htmlFor="service-description" className="mb-1.5 block text-xs font-medium text-gray-700">Descripción</label>
            <textarea id="service-description" rows={4} maxLength={2000} value={descripcion} onChange={(event) => setDescripcion(event.target.value)} placeholder="Describe el servicio, qué incluye y detalles importantes..." className="w-full resize-y rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none" />
          </div>

          <label className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${destacado ? 'border-brand-lavender bg-brand-lavender-soft' : 'border-gray-200 bg-white'} cursor-pointer`}>
            <input type="checkbox" checked={destacado} disabled={disableFeatured} onChange={(event) => setDestacado(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-brand-lavender-dark disabled:opacity-50" />
            <div>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111827]">
                <Star className={`h-3.5 w-3.5 ${destacado ? 'fill-brand-lavender text-brand-lavender' : 'text-gray-500'}`} aria-hidden="true" />
                Mostrar en el carrusel principal
              </span>
              <p className="mt-0.5 text-xs text-gray-500">{disableFeatured ? 'Ejecuta supabase/schema.sql para habilitar esta opción.' : 'Los servicios marcados podrán aparecer en el carrusel de inicio.'}</p>
            </div>
          </label>

          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
            <button type="button" onClick={onClose} disabled={isSaving} className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-[#F9FAFB]">Cancelar</button>
            <button type="submit" disabled={isSaving || isUploading} className="rounded-lg bg-[#111827] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] disabled:opacity-60">
              {isSaving ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear servicio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
