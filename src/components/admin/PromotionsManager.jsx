import { useEffect, useState } from 'react';
import { Pause, Play, Plus, Trash2 } from 'lucide-react';
import ProductImage from '../ProductImage.jsx';
import { useCatalog } from '../../context/CatalogContext.jsx';
import { usePromotions } from '../../context/PromotionsContext.jsx';

export default function PromotionsManager() {
  const { categories, products } = useCatalog();
  const { promotions, isLoading, isDemoMode, createPromotion, deletePromotion, togglePromotion, reloadPromotions } = usePromotions();
  useEffect(() => { reloadPromotions(); }, [reloadPromotions]);
  const [titulo, setTitulo] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [destinoTipo, setDestinoTipo] = useState('categoria');
  const [destinoValor, setDestinoValor] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const matchingProducts = products.filter((product) => product.nombre.toLowerCase().includes(productSearch.trim().toLowerCase()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const result = await createPromotion({ titulo, imagen_url: imagenUrl, destino_tipo: destinoTipo, destino_valor: destinoValor, producto_ids: selectedProducts });
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setTitulo('');
    setImagenUrl('');
    setDestinoValor('');
    setSelectedProducts([]);
    setProductSearch('');
    setNotice('Promoción publicada.');
  }

  async function handleToggle(promotion) {
    const result = await togglePromotion(promotion);
    if (result.error) setError(result.error);
    else setNotice(promotion.activa ? 'Promoción desactivada.' : 'Promoción activada.');
  }

  async function handleDelete(promotion) {
    const result = await deletePromotion(promotion);
    if (result.error) setError(result.error);
    else setNotice('Promoción eliminada.');
  }

  return (
    <section className="space-y-6">
      <header><h2 className="text-lg font-semibold tracking-tight text-[#111827]">Promociones y Especiales</h2><p className="mt-1 text-sm text-gray-500">Crea banners activos para la página de inicio y elige a dónde llevará cada uno.</p></header>
      {isDemoMode && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">Modo demostración: las promociones se guardan solo en este navegador.</p>}
      <form onSubmit={handleSubmit} className="grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 md:grid-cols-2">
        <label className="min-w-0 text-xs font-medium text-gray-700">Título<input required value={titulo} onChange={(event) => setTitulo(event.target.value)} maxLength={120} placeholder="Ej. Especial de temporada" className="mt-1.5 w-full min-w-0 rounded-lg border border-gray-200 bg-[#F9FAFB] px-3 py-2.5 text-sm font-normal text-[#111827] outline-none focus:border-brand-lavender" /></label>
        <label className="min-w-0 text-xs font-medium text-gray-700">Imagen (URL)<input type="url" value={imagenUrl} onChange={(event) => setImagenUrl(event.target.value)} placeholder="https://..." className="mt-1.5 w-full min-w-0 rounded-lg border border-gray-200 bg-[#F9FAFB] px-3 py-2.5 text-sm font-normal text-[#111827] outline-none focus:border-brand-lavender" /></label>
        <label className="min-w-0 text-xs font-medium text-gray-700">Destino<select value={destinoTipo} onChange={(event) => { setDestinoTipo(event.target.value); setDestinoValor(''); setSelectedProducts([]); setProductSearch(''); }} className="mt-1.5 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal text-[#111827] outline-none focus:border-brand-lavender"><option value="categoria">Categoría</option><option value="ofertas">Ofertas</option><option value="productos">Productos (página de promoción)</option></select></label>
        {destinoTipo === 'categoria' ? <label className="min-w-0 text-xs font-medium text-gray-700">Categoría<select required value={destinoValor} onChange={(event) => setDestinoValor(event.target.value)} className="mt-1.5 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal text-[#111827] outline-none focus:border-brand-lavender"><option value="">Selecciona categoría</option>{categories.map((category) => <option key={category.id} value={category.slug || category.nombre}>{category.nombre}</option>)}</select></label> : destinoTipo === 'productos' ? <div className="min-w-0 space-y-2 text-xs font-medium text-gray-700 md:col-span-2"><label className="block">Buscar productos<input type="search" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Escribe el nombre del producto…" className="mt-1.5 w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3 py-2.5 text-sm font-normal" /></label><p className="text-gray-500">Seleccionados: {selectedProducts.length}</p><div className="max-h-52 overflow-y-auto rounded-lg border border-gray-200">{matchingProducts.map((product) => <label key={product.id} className="flex cursor-pointer items-center gap-2 border-b border-gray-100 px-3 py-2 last:border-0 hover:bg-gray-50"><input type="checkbox" checked={selectedProducts.includes(String(product.id))} onChange={(event) => setSelectedProducts((current) => event.target.checked ? [...current, String(product.id)] : current.filter((id) => id !== String(product.id)))} /><span className="min-w-0 truncate">{product.nombre}</span></label>)}{matchingProducts.length === 0 && <p className="p-3 text-gray-500">No se encontraron productos.</p>}</div></div> : <p className="self-end text-xs text-gray-500">El banner abrirá todos los productos con oferta válida.</p>}
        <div className="md:col-span-2"><button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50 sm:w-auto"><Plus className="h-4 w-4"/>{busy ? 'Publicando…' : 'Crear promoción'}</button></div>
      </form>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      {isLoading ? <div className="h-28 animate-pulse rounded-xl bg-gray-100"/> : promotions.length ? <ul className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">{promotions.map((promotion) => <li key={promotion.id} className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-3"><div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">{promotion.imagen_url && <ProductImage src={promotion.imagen_url} alt=""/>}</div><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium text-[#111827]">{promotion.titulo}</p><p className="mt-1 break-words text-xs text-gray-500">{promotion.destino_tipo === 'productos' ? `Productos · ${(promotion.producto_ids || []).length} seleccionados` : promotion.destino_tipo}{promotion.destino_valor ? ` · ${promotion.destino_valor}` : ''}</p></div><div className="flex basis-full justify-end gap-2 sm:basis-auto"><button type="button" onClick={() => handleToggle(promotion)} aria-label={`${promotion.activa ? 'Desactivar' : 'Activar'} promoción ${promotion.titulo}`} title={promotion.activa ? 'Desactivar' : 'Activar'} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">{promotion.activa ? <Pause className="h-4 w-4"/> : <Play className="h-4 w-4"/>}</button><button type="button" onClick={() => handleDelete(promotion)} aria-label={`Eliminar promoción ${promotion.titulo}`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4"/></button></div></li>)}</ul> : <p className="rounded-xl border border-dashed border-gray-300 px-4 py-10 text-center text-sm text-gray-500">Todavía no hay promociones. Crea la primera desde el formulario.</p>}
      {!isDemoMode && <p className="text-xs leading-relaxed text-gray-400">Si falla el guardado, ejecuta el schema actualizado y confirma que la sesión admin tenga permisos sobre <code>promociones</code>.</p>}
    </section>
  );
}
