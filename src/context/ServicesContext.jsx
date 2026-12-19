import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_SERVICES } from '../data/services.js';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const DEMO_SERVICES_KEY = 'cjc_demo_services_v1';
const SERVICES_COLUMNS = 'id, nombre, precio, descripcion, imagen_url, activo';
const SERVICES_COLUMNS_WITH_FEATURED = `${SERVICES_COLUMNS}, destacado`;
const ServicesContext = createContext(null);

function readDemoServices() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(DEMO_SERVICES_KEY) || 'null');
    return Array.isArray(stored) ? stored : DEMO_SERVICES;
  } catch {
    return DEMO_SERVICES;
  }
}

function normalizeService(service) {
  return {
    id: service.id,
    nombre: String(service.nombre ?? '').trim(),
    precio: service.precio === '' || service.precio == null ? null : Number(service.precio),
    descripcion: String(service.descripcion ?? '').trim(),
    imagen_url: String(service.imagen_url ?? '').trim(),
    destacado: Boolean(service.destacado),
    activo: service.activo !== false,
  };
}

function sortServices(list) {
  return [...list].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
}

function persistDemoServices(next) {
  try {
    window.localStorage.setItem(DEMO_SERVICES_KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable in private browsing or when quota is exhausted.
  }
}

function isMissingFeaturedColumn(error) {
  const message = String(error?.message ?? '').toLowerCase();
  return error?.code === '42703' || error?.code === 'PGRST204' || message.includes('destacado');
}

function validateService(input) {
  const nombre = String(input.nombre ?? '').trim();
  const precio = input.precio === '' || input.precio == null ? null : Number(input.precio);
  if (!nombre) return { error: 'El nombre del servicio es obligatorio.' };
  if (precio !== null && (!Number.isFinite(precio) || precio < 0)) {
    return { error: 'Ingresa un precio válido mayor o igual a 0.' };
  }
  return {
    payload: {
      nombre,
      precio,
      descripcion: String(input.descripcion ?? '').trim() || null,
      imagen_url: String(input.imagen_url ?? '').trim() || null,
      destacado: Boolean(input.destacado),
      activo: input.activo !== false,
    },
  };
}

export function ServicesProvider({ children }) {
  const [services, setServices] = useState(() =>
    isSupabaseConfigured ? [] : sortServices(readDemoServices().map(normalizeService))
  );
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [missingFeaturedColumn, setMissingFeaturedColumn] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    let cancelled = false;
    setIsLoading(true);
    setError('');

    async function loadServices() {
      let result = await supabase
        .from('servicios')
        .select(SERVICES_COLUMNS_WITH_FEATURED)
        .order('nombre', { ascending: true });
      let missingFeatured = false;

      if (result.error && isMissingFeaturedColumn(result.error)) {
        missingFeatured = true;
        result = await supabase
          .from('servicios')
          .select(SERVICES_COLUMNS)
          .order('nombre', { ascending: true });
      }
      if (cancelled) return;

      setMissingFeaturedColumn(missingFeatured);
      if (result.error) {
        setError(
          result.error.code === '42P01' || result.error.code === 'PGRST205'
            ? 'Falta crear la tabla "servicios". Ejecuta supabase/schema.sql en Supabase.'
            : `No se pudieron cargar los servicios: ${result.error.message}`
        );
        setServices([]);
      } else {
        setServices(sortServices((result.data ?? []).map(normalizeService)));
      }
      setIsLoading(false);
    }

    loadServices().catch((loadError) => {
      if (cancelled) return;
      setError(`No se pudieron cargar los servicios: ${loadError.message || 'error de conexión'}`);
      setServices([]);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reloadServices = useCallback(() => setReloadKey((key) => key + 1), []);

  const createService = useCallback(async (input) => {
    const validated = validateService(input);
    if (validated.error) return { error: validated.error };
    const payload = validated.payload;

    if (!isSupabaseConfigured || !supabase) {
      const generatedId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const created = normalizeService({ ...payload, id: `demo-service-${generatedId}` });
      setServices((current) => {
        const next = sortServices([...current, created]);
        persistDemoServices(next);
        return next;
      });
      return { data: created, error: null };
    }

    const remotePayload = { ...payload };
    if (missingFeaturedColumn) delete remotePayload.destacado;
    const columns = missingFeaturedColumn ? SERVICES_COLUMNS : SERVICES_COLUMNS_WITH_FEATURED;
    const { data, error: insertError } = await supabase
      .from('servicios')
      .insert(remotePayload)
      .select(columns)
      .single();
    if (insertError) return { error: insertError.message || 'No se pudo crear el servicio.' };

    const created = normalizeService(data);
    setServices((current) => sortServices([...current, created]));
    return { data: created, error: null };
  }, [missingFeaturedColumn]);

  const updateService = useCallback(async (id, input) => {
    const validated = validateService(input);
    if (validated.error) return { error: validated.error };
    const payload = validated.payload;

    if (!isSupabaseConfigured || !supabase) {
      const updated = normalizeService({ ...payload, id });
      setServices((current) => {
        const next = sortServices(current.map((service) => String(service.id) === String(id) ? updated : service));
        persistDemoServices(next);
        return next;
      });
      return { data: updated, error: null };
    }

    const remotePayload = { ...payload };
    if (missingFeaturedColumn) delete remotePayload.destacado;
    const columns = missingFeaturedColumn ? SERVICES_COLUMNS : SERVICES_COLUMNS_WITH_FEATURED;
    const { data, error: updateError } = await supabase
      .from('servicios')
      .update(remotePayload)
      .eq('id', id)
      .select(columns)
      .single();
    if (updateError) return { error: updateError.message || 'No se pudo actualizar el servicio.' };

    const updated = normalizeService(data);
    setServices((current) => sortServices(current.map((service) => String(service.id) === String(id) ? updated : service)));
    return { data: updated, error: null };
  }, [missingFeaturedColumn]);

  const toggleServiceFeatured = useCallback(async (service) => {
    if (isSupabaseConfigured && missingFeaturedColumn) {
      return { error: 'Ejecuta supabase/schema.sql para añadir "destacado" a servicios y habilitar el carrusel.' };
    }
    const nextValue = !service.destacado;

    if (!isSupabaseConfigured || !supabase) {
      setServices((current) => {
        const next = sortServices(current.map((item) => String(item.id) === String(service.id) ? { ...item, destacado: nextValue } : item));
        persistDemoServices(next);
        return next;
      });
      return { error: null };
    }

    const { data, error: updateError } = await supabase
      .from('servicios')
      .update({ destacado: nextValue })
      .eq('id', service.id)
      .select('id, destacado');
    if (updateError) return { error: updateError.message || 'No se pudo actualizar el servicio destacado.' };
    if (!data?.length) return { error: 'No se pudo actualizar el servicio. Verifica las políticas RLS.' };

    setServices((current) => current.map((item) => String(item.id) === String(service.id) ? { ...item, destacado: nextValue } : item));
    return { error: null };
  }, [missingFeaturedColumn]);

  const toggleServiceActive = useCallback(async (service) => {
    const activo = service.activo === false;
    if (!isSupabaseConfigured || !supabase) {
      setServices((current) => { const next = current.map((item) => String(item.id) === String(service.id) ? { ...item, activo } : item); persistDemoServices(next); return next; });
      return { error: null };
    }
    const { data, error } = await supabase.from('servicios').update({ activo }).eq('id', service.id).select('id, activo');
    if (error) return { error: error.message || 'No se pudo cambiar la disponibilidad. Ejecuta el schema actualizado.' };
    setServices((current) => current.map((item) => String(item.id) === String(service.id) ? { ...item, activo } : item));
    return { error: null };
  }, []);

  const deleteService = useCallback(async (id) => {
    if (!isSupabaseConfigured || !supabase) {
      setServices((current) => {
        const next = current.filter((service) => String(service.id) !== String(id));
        persistDemoServices(next);
        return next;
      });
      return { error: null };
    }

    const { data, error: deleteError } = await supabase
      .from('servicios')
      .delete()
      .eq('id', id)
      .select('id');
    if (deleteError) return { error: deleteError.message || 'No se pudo eliminar el servicio.' };
    if (!data?.length) return { error: 'No se pudo eliminar el servicio. Verifica las políticas RLS.' };

    setServices((current) => current.filter((service) => String(service.id) !== String(id)));
    return { error: null };
  }, []);

  const resetDemoServices = useCallback(() => {
    if (isSupabaseConfigured) return;
    const defaults = sortServices(DEMO_SERVICES.map(normalizeService));
    setServices(defaults);
    persistDemoServices(defaults);
  }, []);

  const featuredServices = useMemo(() => services.filter((service) => service.destacado && service.activo !== false), [services]);
  const value = useMemo(() => ({
    services,
    featuredServices,
    isLoading,
    error,
    missingFeaturedColumn,
    isDemoMode: !isSupabaseConfigured,
    reloadServices,
    createService,
    updateService,
    toggleServiceFeatured,
    deleteService,
    toggleServiceActive,
    resetDemoServices,
  }), [services, featuredServices, isLoading, error, missingFeaturedColumn, reloadServices, createService, updateService, toggleServiceFeatured, deleteService, toggleServiceActive, resetDemoServices]);

  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices() {
  const context = useContext(ServicesContext);
  if (!context) throw new Error('useServices debe usarse dentro de ServicesProvider.');
  return context;
}
