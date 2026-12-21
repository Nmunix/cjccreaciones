import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Star, Upload, X } from 'lucide-react';
import { STORE_CONFIG } from '../../config/store.js';
import ProductImage from '../ProductImage.jsx';
import SelectDropdown from '../SelectDropdown.jsx';
import {
  cleanVariantImages,
  cleanVariantPrices,
  getVariantGroups,
  normalizeAttributes,
} from '../../utils/variants.js';

// Extrae SOLO los grupos de variantes seleccionables (valor Array no vacío).
// Los valores string son especificaciones fijas y nunca entran aquí.
// Devuelve null si el JSON está a medio escribir/inválido para conservar los
// últimos grupos válidos sin que la caja de variantes parpadee al teclear.
function parseVariantGroupsFromJson(json) {
  try {
    const parsed = JSON.parse(json || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
    return getVariantGroups(normalizeAttributes(parsed));
  } catch {
    return null;
  }
}

export default function ProductFormModal({
  initialProduct,
  categoryNames,
  disableFeatured,
  onClose,
  onSave,
  onUploadImage,
}) {
  const isEditing = Boolean(initialProduct);

  // Referencia al contenedor con scroll (form) para preservar scrollTop durante
  // la subida de imágenes y evitar que el navegador lo desplace automáticamente.
  const scrollRef = useRef(null);
  const savedScrollTop = useRef(0);

  const [nombre, setNombre] = useState(initialProduct?.nombre ?? '');
  const [precio, setPrecio] = useState(
    initialProduct?.precio !== undefined ? String(initialProduct.precio) : ''
  );
  const [precioOferta, setPrecioOferta] = useState(initialProduct?.precio_oferta == null ? '' : String(initialProduct.precio_oferta));
  const [categoria, setCategoria] = useState(initialProduct?.categoria ?? '');
  const [imagenUrl, setImagenUrl] = useState(initialProduct?.imagen_url ?? '');
  const [descripcion, setDescripcion] = useState(initialProduct?.descripcion ?? '');
  const [atributosJson, setAtributosJson] = useState(JSON.stringify(initialProduct?.atributos ?? {}, null, 2));
  const [destacado, setDestacado] = useState(Boolean(initialProduct?.destacado));

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [variantImages, setVariantImages] = useState(() =>
    cleanVariantImages(initialProduct?.atributos, initialProduct?.imagenes_atributos),
  );
  const [variantPrices, setVariantPrices] = useState(() =>
    cleanVariantPrices(initialProduct?.atributos, initialProduct?.precios_atributos),
  );
  const [uploadingKey, setUploadingKey] = useState(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSaving, onClose]);

  const selectableCategories =
    categoria && !categoryNames.includes(categoria)
      ? [categoria, ...categoryNames]
      : categoryNames;

  const [variantGroups, setVariantGroups] = useState(
    () => parseVariantGroupsFromJson(atributosJson) ?? [],
  );

  useEffect(() => {
    const next = parseVariantGroupsFromJson(atributosJson);
    // Si el JSON es inválido (se está editando), conserva los últimos grupos de
    // variantes válidos; si solo hay strings, next = [] y la caja se oculta.
    if (next !== null) setVariantGroups(next);
  }, [atributosJson]);

  // Restaura la posición de scroll del contenedor cuando cambia el estado de
  // subida, de modo que abrir el selector de archivos o actualizar `uploading`
  // no desplace el modal automáticamente.
  useLayoutEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = savedScrollTop.current;
    }
  }, [uploadingKey, isUploading]);

  async function handleVariantFileChange(event, key, value) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const uploadKey = `${key}::${value}`;
    setErrorMessage('');
    setUploadingKey(uploadKey);
    const result = await onUploadImage(file);
    setUploadingKey(null);

    if (result.error) {
      setErrorMessage(result.error);
    } else if (result.url) {
      setVariantImages((prev) => ({
        ...prev,
        [key]: { ...(prev[key] || {}), [value]: result.url },
      }));
    }
  }

  function handleRemoveVariantImage(key, value) {
    setVariantImages((prev) => {
      const next = { ...prev };
      if (next[key]) {
        const values = { ...next[key] };
        delete values[value];
        if (Object.keys(values).length === 0) delete next[key];
        else next[key] = values;
      }
      return next;
    });
  }

  // Precio opcional por variante (RD$). Vacío = usa el precio general del producto.
  // Solo se guardan entradas válidas; las claves huérfanas se limpian al enviar.
  function handleVariantPriceChange(key, value, raw) {
    setVariantPrices((prev) => {
      const next = { ...prev };
      const group = { ...(next[key] || {}) };
      if (raw === '' || raw == null) {
        delete group[value];
      } else {
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0) return prev;
        group[value] = num;
      }
      if (Object.keys(group).length === 0) delete next[key];
      else next[key] = group;
      return next;
    });
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMessage('');
    setIsUploading(true);
    const result = await onUploadImage(file);
    setIsUploading(false);

    if (result.error) {
      setErrorMessage(result.error);
    } else if (result.url) {
      setImagenUrl(result.url);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setIsSaving(true);

    let parsedAttrs;
    try {
      parsedAttrs = JSON.parse(atributosJson || '{}');
      if (!parsedAttrs || Array.isArray(parsedAttrs) || typeof parsedAttrs !== 'object') {
        throw new Error('Atributos no es objeto');
      }
    } catch {
      setIsSaving(false);
      setErrorMessage('Los atributos deben ser un objeto JSON válido. Ejemplo: {"Marca":"CRUBEC","Color":["Rojo","Azul"]}');
      return;
    }

    for (const [attrKey, rawValue] of Object.entries(parsedAttrs)) {
      if (Array.isArray(rawValue)) continue;
      if (rawValue === null || typeof rawValue === 'object') {
        setIsSaving(false);
        setErrorMessage(`El atributo "${attrKey}" debe ser un texto (string) o un arreglo de opciones.`);
        return;
      }
    }

    // Normalizamos atributos y construimos imágenes/precios únicamente para
    // grupos Array válidos y opciones existentes: se eliminan todas las claves
    // huérfanas (de strings fijos, grupos borrados u opciones quitadas).
    const atributos = normalizeAttributes(parsedAttrs);
    const imagenes_atributos = cleanVariantImages(atributos, variantImages);
    const precios_atributos = cleanVariantPrices(atributos, variantPrices);

    const result = await onSave({
      nombre,
      precio,
      precio_oferta: precioOferta,
      categoria,
      imagen_url: imagenUrl,
      descripcion,
      atributos,
      imagenes_atributos,
      precios_atributos,
      destacado,
      activo: initialProduct?.activo !== false,
    });

    setIsSaving(false);

    if (result?.error) {
      setErrorMessage(result.error);
    } else {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={() => !isSaving && onClose()}
        aria-hidden="true"
      />

      <div className="animate-scale-in relative z-10 flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
          <h2
            id="product-form-title"
            className="text-base font-semibold tracking-tight text-[#111827]"
          >
            {isEditing ? 'Editar producto' : 'Nuevo producto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Cerrar formulario"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#111827]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form ref={scrollRef} onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="h-32 w-28 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[#F9FAFB]">
              <ProductImage src={imagenUrl} alt={nombre || 'Vista previa'} iconClassName="h-6 w-6" />
            </div>

            <div className="flex-1 space-y-2.5">
              <label
                htmlFor="prod-image"
                className="block text-xs font-medium text-gray-700"
              >
                Imagen principal (portada)
              </label>
              <input
                id="prod-image"
                type="text"
                value={imagenUrl}
                onChange={(event) => setImagenUrl(event.target.value)}
                placeholder="https://.../imagen.jpg"
                className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3 py-2 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (scrollRef.current) savedScrollTop.current = scrollRef.current.scrollTop;
                  document.getElementById('main-product-image-input')?.click();
                }}
                disabled={isUploading || isSaving}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-brand-lavender hover:bg-brand-lavender-soft disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isUploading ? 'Subiendo imagen...' : 'Subir imagen'}</span>
              </button>
              <input
                id="main-product-image-input"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
              <p className="text-[11px] text-gray-500">Esta es la foto de portada y respaldo. Al elegir una variante con su propia foto, la imagen principal se reemplaza automáticamente.</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="prod-name"
              className="mb-1.5 block text-xs font-medium text-gray-700"
            >
              Nombre *
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
              placeholder="Ej. Taza de Cerámica Mate"
              className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prod-price"
                className="mb-1.5 block text-xs font-medium text-gray-700"
              >
                Precio ({STORE_CONFIG.currencySymbol}) *
              </label>
              <input
                id="prod-price"
                type="number"
                required
                min="0"
                step="0.01"
                value={precio}
                onChange={(event) => setPrecio(event.target.value)}
                placeholder="1200.00"
                className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] tabular-nums placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prod-category"
                className="mb-1.5 block text-xs font-medium text-gray-700"
              >
                Categoría
              </label>
              <SelectDropdown
                id="prod-category"
                label="Categoría"
                options={[
                  { value: '', label: 'Sin categoría' },
                  ...selectableCategories.map((cat) => ({ value: cat, label: cat })),
                ]}
                value={categoria}
                onChange={setCategoria}
                className="w-full"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prod-offer-price" className="mb-1.5 block text-xs font-medium text-gray-700">Precio de oferta ({STORE_CONFIG.currencySymbol}, opcional)</label>
            <input id="prod-offer-price" type="number" min="0" step="0.01" value={precioOferta} onChange={(event) => setPrecioOferta(event.target.value)} placeholder="Dejar vacío si no aplica" className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] tabular-nums placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none" />
          </div>

          <div>
            <label
              htmlFor="prod-desc"
              className="mb-1.5 block text-xs font-medium text-gray-700"
            >
              Descripción
            </label>
            <textarea
              id="prod-desc"
              rows={4}
              value={descripcion}
              onChange={(event) => setDescripcion(event.target.value)}
              placeholder="Describe materiales, medidas, detalles y cuidados..."
              className="w-full resize-y rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prod-attributes" className="mb-1.5 block text-xs font-medium text-gray-700">Atributos y opciones (JSON)</label>
            <textarea id="prod-attributes" rows={3} value={atributosJson} onChange={(event) => setAtributosJson(event.target.value)} placeholder={'{"Marca":"CRUBEC","Color":["Rojo","Azul"]}'} className="w-full resize-y rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 font-mono text-xs text-[#111827] placeholder:text-gray-500 focus:border-brand-lavender focus:bg-white focus:outline-none" />
            <p className="mt-1 text-[11px] text-gray-500">Texto (string) = especificación fija solo informativa (sin foto ni precio propio). Arreglo ([]) = variante seleccionable con foto y precio opcionales.</p>
          </div>

          {variantGroups.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-xs font-medium text-gray-700">
                Imágenes y precios por variante (opcional)
              </h3>
              <div className="space-y-4 rounded-xl border border-gray-200 bg-[#F9FAFB] p-3">
                {variantGroups.map((group, groupIndex) => (
                  <div key={group.key} className="space-y-2.5">
                    <p className="text-xs font-semibold text-[#111827]">{group.key}</p>
                    {group.values.map((value, valueIndex) => {
                      const url = variantImages[group.key]?.[value];
                      const isUploading = uploadingKey === `${group.key}::${value}`;
                      const fileInputId = `variant-file-${groupIndex}-${valueIndex}`;
                      return (
                        <div
                          key={`${group.key}::${value}`}
                          className="flex items-center gap-3 rounded-lg bg-white p-2 ring-1 ring-gray-100"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
                            <ProductImage src={url || ''} alt={`${group.key}: ${value}`} iconClassName="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#111827]">{value}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (scrollRef.current) savedScrollTop.current = scrollRef.current.scrollTop;
                                  document.getElementById(fileInputId)?.click();
                                }}
                                disabled={isUploading || isSaving}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-brand-lavender hover:bg-brand-lavender-soft disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isUploading ? 'Subiendo…' : url ? 'Cambiar foto' : 'Subir foto'}</span>
                              </button>
                              <input
                                id={fileInputId}
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                onChange={(event) => handleVariantFileChange(event, group.key, value)}
                                className="hidden"
                              />
                              {url && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveVariantImage(group.key, value)}
                                  disabled={isUploading || isSaving}
                                  className="inline-flex items-center rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                                >
                                  Quitar
                                </button>
                              )}
                            </div>
                            <label className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
                              <span>Precio ({STORE_CONFIG.currencySymbol}, opcional):</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={variantPrices[group.key]?.[value] ?? ''}
                                placeholder={precio !== '' && precio != null ? String(precio) : 'general'}
                                onChange={(event) => handleVariantPriceChange(group.key, value, event.target.value)}
                                className="w-24 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs tabular-nums text-[#111827] focus:border-brand-lavender focus:outline-none"
                                aria-label={`Precio opcional para ${group.key}: ${value}`}
                              />
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-gray-500">
                Solo aparecen variantes en formato arreglo (ej. Color: ["Rojo", "Azul"]). Si una opción no tiene foto propia se usa la portada; si dejas su precio vacío se usa el precio general del producto.
              </p>
            </div>
          )}

          <label
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
              destacado
                ? 'border-brand-lavender bg-brand-lavender-soft'
                : 'border-gray-200 bg-white'
            } ${disableFeatured ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
          >
            <input
              type="checkbox"
              checked={destacado}
              disabled={disableFeatured}
              onChange={(event) => setDestacado(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-brand-lavender-dark"
            />
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111827]">
                <Star
                  className={`h-3.5 w-3.5 ${
                    destacado ? 'fill-brand-lavender text-brand-lavender' : 'text-gray-500'
                  }`}
                  aria-hidden="true"
                />
                Mostrar en el carrusel principal (Hero)
              </span>
              <p className="mt-0.5 text-xs text-gray-500">
                {disableFeatured
                  ? 'Ejecuta supabase/schema.sql para habilitar la columna "destacado".'
                  : 'Los productos marcados aparecerán en el carrusel destacado al inicio del catálogo.'}
              </p>
            </div>
          </label>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-[#F9FAFB]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="rounded-lg bg-[#111827] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] disabled:opacity-60"
            >
              {isSaving
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
