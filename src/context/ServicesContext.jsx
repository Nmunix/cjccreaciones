import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_SERVICES } from '../data/services.js';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const DEMO_SERVICES_KEY = 'cjc_demo_services_v1';
const SERVICES_COLUMNS = 'id, nombre, precio, descripcion, imagen_url';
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
    },
  };
}

export function ServicesProvider({ children }) {
  const [services, setServices] = useState(() =>
    isSupabaseConfigured ? [] : sortServices(readDemoServices().map(normalizeService))
  );
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    let cancelled = false;
    setIsLoading(true);
    setError('');

    supabase
      .from('servicios')
      .select(SERVICES_COLUMNS)
      .order('nombre', { ascending: true })
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          setError(
            queryError.code === '42P01' || queryError.code === 'PGRST205'
              ? 'Falta crear la tabla "servicios". Ejecuta supabase/schema.sql en Supabase.'
              : `No se pudieron cargar los servicios: ${queryError.message}`
          );
          setServices([]);
        } else {
          setServices(sortServices((data ?? []).map(normalizeService)));
        }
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
      const next = sortServices([...services, created]);
      setServices(next);
      persistDemoServices(next);
      return { data: created, error: null };
    }

    const { data, error: insertError } = await supabase
      .from('servicios')
      .insert(payload)
      .select(SERVICES_COLUMNS)
      .single();
    if (insertError) return { error: insertError.message || 'No se pudo crear el servicio.' };

    const created = normalizeService(data);
    setServices((current) => sortServices([...current, created]));
    return { data: created, error: null };
  }, [services]);

  const updateService = useCallback(async (id, input) => {
    const validated = validateService(input);
    if (validated.error) return { error: validated.error };
    const payload = validated.payload;

    if (!isSupabaseConfigured || !supabase) {
      const updated = normalizeService({ ...payload, id });
      const next = sortServices(services.map((service) => String(service.id) === String(id) ? updated : service));
      setServices(next);
      persistDemoServices(next);
      return { data: updated, error: null };
    }

    const { data, error: updateError } = await supabase
      .from('servicios')
      .update(payload)
      .eq('id', id)
      .select(SERVICES_COLUMNS)
      .single();
    if (updateError) return { error: updateError.message || 'No se pudo actualizar el servicio.' };

    const updated = normalizeService(data);
    setServices((current) => sortServices(current.map((service) => String(service.id) === String(id) ? updated : service)));
    return { data: updated, error: null };
  }, [services]);

  const deleteService = useCallback(async (id) => {
    if (!isSupabaseConfigured || !supabase) {
      const next = services.filter((service) => String(service.id) !== String(id));
      setServices(next);
      persistDemoServices(next);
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
  }, [services]);

  const resetDemoServices = useCallback(() => {
    if (isSupabaseConfigured) return;
    setServices(DEMO_SERVICES.map(normalizeService));
    persistDemoServices(DEMO_SERVICES);
  }, []);

  const value = useMemo(() => ({
    services,
    isLoading,
    error,
    isDemoMode: !isSupabaseConfigured,
    reloadServices,
    createService,
    updateService,
    deleteService,
    resetDemoServices,
  }), [services, isLoading, error, reloadServices, createService, updateService, deleteService, resetDemoServices]);

  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices() {
  const context = useContext(ServicesContext);
  if (!context) throw new Error('useServices debe usarse dentro de ServicesProvider.');
  return context;
}
