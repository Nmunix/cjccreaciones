import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const PROMOTIONS_STORAGE_KEY = 'cjc_demo_promotions_v1';
const PROMOTION_COLUMNS = 'id, titulo, imagen_url, destino_tipo, destino_valor, producto_ids, activa';
const PromotionsContext = createContext(null);

function readDemoPromotions() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(PROMOTIONS_STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function saveDemoPromotions(promotions) {
  try { window.localStorage.setItem(PROMOTIONS_STORAGE_KEY, JSON.stringify(promotions)); } catch { /* Storage is optional in demo mode. */ }
}

export function PromotionsProvider({ children }) {
  const [promotions, setPromotions] = useState(() => isSupabaseConfigured ? [] : readDemoPromotions());
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    let active = true;
    setIsLoading(true);
    supabase.from('promociones').select(PROMOTION_COLUMNS).order('id', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        setPromotions(error ? [] : (data || []));
        setIsLoading(false);
      }).catch(() => { if (active) { setPromotions([]); setIsLoading(false); } });
    return () => { active = false; };
  }, [reloadKey]);

  const reloadPromotions = useCallback(() => setReloadKey((current) => current + 1), []);

  const createPromotion = useCallback(async (input) => {
    const titulo = String(input.titulo ?? '').trim();
    const destino_tipo = String(input.destino_tipo ?? '').trim();
    const destino_valor = String(input.destino_valor ?? '').trim();
    const imagen_url = String(input.imagen_url ?? '').trim();
    const producto_ids = [...new Set((input.producto_ids || []).map(String).filter(Boolean))];
    if (!titulo) return { error: 'Escribe el título de la promoción.' };
    if (!['categoria', 'ofertas', 'productos'].includes(destino_tipo)) return { error: 'Selecciona un destino válido.' };
    if (destino_tipo === 'categoria' && !destino_valor) return { error: 'Selecciona una categoría.' };
    if (destino_tipo === 'productos' && !producto_ids.length) return { error: 'Selecciona al menos un producto.' };
    const payload = { titulo, imagen_url: imagen_url || null, destino_tipo, destino_valor: destino_tipo === 'categoria' ? destino_valor : null, producto_ids: destino_tipo === 'productos' ? producto_ids : [], activa: true };
    if (!isSupabaseConfigured || !supabase) {
      const created = { ...payload, id: `demo-promo-${Date.now()}` };
      setPromotions((current) => { const next = [...current, created]; saveDemoPromotions(next); return next; });
      return { data: created, error: null };
    }
    const { data, error } = await supabase.from('promociones').insert(payload).select(PROMOTION_COLUMNS).single();
    if (error) return { error: error.message || 'No se pudo crear la promoción. Verifica supabase/schema.sql y los permisos.' };
    setPromotions((current) => [...current, data]);
    return { data, error: null };
  }, []);

  const deletePromotion = useCallback(async (promotion) => {
    if (!isSupabaseConfigured || !supabase) {
      setPromotions((current) => { const next = current.filter((item) => String(item.id) !== String(promotion.id)); saveDemoPromotions(next); return next; });
      return { error: null };
    }
    const { error } = await supabase.from('promociones').delete().eq('id', promotion.id);
    if (error) return { error: error.message || 'No se pudo eliminar la promoción.' };
    setPromotions((current) => current.filter((item) => String(item.id) !== String(promotion.id)));
    return { error: null };
  }, []);

  const togglePromotion = useCallback(async (promotion) => {
    const activa = !promotion.activa;
    if (!isSupabaseConfigured || !supabase) {
      setPromotions((current) => { const next = current.map((item) => String(item.id) === String(promotion.id) ? { ...item, activa } : item); saveDemoPromotions(next); return next; });
      return { error: null };
    }
    const { data, error } = await supabase.from('promociones').update({ activa }).eq('id', promotion.id).select(PROMOTION_COLUMNS).single();
    if (error) return { error: error.message || 'No se pudo cambiar el estado de la promoción.' };
    setPromotions((current) => [...current.filter((item) => String(item.id) !== String(promotion.id)), data]);
    return { error: null };
  }, []);

  const value = { promotions, isLoading, isDemoMode: !isSupabaseConfigured, reloadPromotions, createPromotion, deletePromotion, togglePromotion };
  return <PromotionsContext.Provider value={value}>{children}</PromotionsContext.Provider>;
}

export function usePromotions() {
  const context = useContext(PromotionsContext);
  if (!context) throw new Error('usePromotions debe usarse dentro de PromotionsProvider.');
  return context;
}
