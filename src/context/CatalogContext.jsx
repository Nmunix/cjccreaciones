import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from '../data/demoProducts.js';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { normalizeText } from '../utils/format.js';

const DEMO_PRODUCTS_KEY = 'cjc_demo_products_v1';
const DEMO_CATEGORIES_KEY = 'cjc_demo_categories_v1';
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_DEMO_IMAGE_BYTES = 450 * 1024;

const CatalogContext = createContext(null);

function sortByNombre(list) {
  return [...list].sort((a, b) =>
    String(a?.nombre ?? '').localeCompare(String(b?.nombre ?? ''), 'es', {
      sensitivity: 'base',
    })
  );
}

function readDemoStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeDemoStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function normalizeProductRow(row) {
  return {
    id: row.id,
    nombre: String(row.nombre ?? '').trim(),
    precio: Number(row.precio) || 0,
    descripcion: row.descripcion ?? '',
    categoria: row.categoria ? String(row.categoria).trim() : '',
    imagen_url: row.imagen_url ? String(row.imagen_url).trim() : '',
    destacado: Boolean(row.destacado),
  };
}

function isMissingColumnError(error, columnName) {
  const msg = String(error?.message ?? '').toLowerCase();
  return (
    error?.code === '42703' ||
    error?.code === 'PGRST204' ||
    msg.includes(columnName.toLowerCase())
  );
}

function isMissingTableError(error, tableName) {
  const msg = String(error?.message ?? '').toLowerCase();
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    (msg.includes('could not find the table') && msg.includes(tableName.toLowerCase())) ||
    (msg.includes('does not exist') && msg.includes(tableName.toLowerCase()))
  );
}

function generateLocalId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });
}

export function CatalogProvider({ children }) {
  const [products, setProducts] = useState(() =>
    isSupabaseConfigured
      ? []
      : sortByNombre(readDemoStorage(DEMO_PRODUCTS_KEY, DEMO_PRODUCTS).map(normalizeProductRow))
  );
  const [categories, setCategories] = useState(() =>
    isSupabaseConfigured
      ? []
      : sortByNombre(readDemoStorage(DEMO_CATEGORIES_KEY, DEMO_CATEGORIES))
  );
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState('');
  const [schemaWarnings, setSchemaWarnings] = useState({
    missingDestacado: false,
    missingCategoriasTable: false,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;

    async function loadCatalog() {
      setIsLoading(true);
      setErrorMessage('');

      let missingDestacado = false;
      let missingCategoriasTable = false;

      let productsRes = await supabase
        .from('productos')
        .select('id, nombre, precio, descripcion, categoria, imagen_url, destacado')
        .order('nombre', { ascending: true });

      if (productsRes.error && isMissingColumnError(productsRes.error, 'destacado')) {
        missingDestacado = true;
        productsRes = await supabase
          .from('productos')
          .select('id, nombre, precio, descripcion, categoria, imagen_url')
          .order('nombre', { ascending: true });
      }

      if (cancelled) return;

      if (productsRes.error) {
        setErrorMessage(
          'No pudimos cargar el catálogo desde Supabase. Verifica tu conexión, VITE_SUPABASE_PUBLISHABLE_KEY y las políticas de lectura de la tabla "productos".'
        );
        setProducts([]);
        setCategories([]);
        setSchemaWarnings({ missingDestacado, missingCategoriasTable });
        setIsLoading(false);
        return;
      }

      const loadedProducts = sortByNombre(
        (productsRes.data ?? []).map(normalizeProductRow)
      );

      const categoriesRes = await supabase
        .from('categorias')
        .select('id, nombre')
        .order('nombre', { ascending: true });

      if (cancelled) return;

      let loadedCategories = [];
      if (categoriesRes.error) {
        if (isMissingTableError(categoriesRes.error, 'categorias')) {
          missingCategoriasTable = true;
        }
        const unique = new Set();
        for (const item of loadedProducts) {
          if (item.categoria) unique.add(item.categoria);
        }
        loadedCategories = sortByNombre(
          Array.from(unique).map((nombre) => ({ id: nombre, nombre }))
        );
      } else {
        loadedCategories = sortByNombre(
          (categoriesRes.data ?? []).map((row) => ({
            id: row.id,
            nombre: String(row.nombre ?? '').trim(),
          }))
        );
      }

      setProducts(loadedProducts);
      setCategories(loadedCategories);
      setSchemaWarnings({ missingDestacado, missingCategoriasTable });
      setIsLoading(false);
    }

    loadCatalog();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setReloadKey((count) => count + 1);
  }, []);

  const persistDemoProducts = useCallback((updater) => {
    setProducts((current) => {
      const next = sortByNombre(updater(current));
      writeDemoStorage(DEMO_PRODUCTS_KEY, next);
      return next;
    });
  }, []);

  const persistDemoCategories = useCallback((updater) => {
    setCategories((current) => {
      const next = sortByNombre(updater(current));
      writeDemoStorage(DEMO_CATEGORIES_KEY, next);
      return next;
    });
  }, []);

  const createProduct = useCallback(
    async (input) => {
      const nombre = String(input.nombre ?? '').trim();
      const precio = Number(input.precio);
      const categoria = String(input.categoria ?? '').trim();
      const descripcion = String(input.descripcion ?? '').trim();
      const imagen_url = String(input.imagen_url ?? '').trim();
      const destacado = Boolean(input.destacado);

      if (!nombre) return { error: 'El nombre del producto es obligatorio.' };
      if (!Number.isFinite(precio) || precio < 0) {
        return { error: 'Ingresa un precio válido mayor o igual a 0.' };
      }

      if (!isSupabaseConfigured || !supabase) {
        const created = normalizeProductRow({
          id: generateLocalId('demo'),
          nombre,
          precio,
          categoria,
          descripcion,
          imagen_url,
          destacado,
        });
        persistDemoProducts((current) => [...current, created]);
        return { data: created, error: null };
      }

      const payload = {
        nombre,
        precio,
        categoria: categoria || null,
        descripcion: descripcion || null,
        imagen_url: imagen_url || null,
      };
      if (!schemaWarnings.missingDestacado) {
        payload.destacado = destacado;
      }

      const selectCols = schemaWarnings.missingDestacado
        ? 'id, nombre, precio, descripcion, categoria, imagen_url'
        : 'id, nombre, precio, descripcion, categoria, imagen_url, destacado';

      const { data, error } = await supabase
        .from('productos')
        .insert(payload)
        .select(selectCols)
        .single();

      if (error) {
        return { error: error.message || 'No se pudo crear el producto.' };
      }

      const normalized = normalizeProductRow(data);
      setProducts((current) => sortByNombre([...current, normalized]));
      return { data: normalized, error: null };
    },
    [persistDemoProducts, schemaWarnings.missingDestacado]
  );

  const updateProduct = useCallback(
    async (id, input) => {
      const nombre = String(input.nombre ?? '').trim();
      const precio = Number(input.precio);
      const categoria = String(input.categoria ?? '').trim();
      const descripcion = String(input.descripcion ?? '').trim();
      const imagen_url = String(input.imagen_url ?? '').trim();
      const destacado = Boolean(input.destacado);

      if (!nombre) return { error: 'El nombre del producto es obligatorio.' };
      if (!Number.isFinite(precio) || precio < 0) {
        return { error: 'Ingresa un precio válido mayor o igual a 0.' };
      }

      if (!isSupabaseConfigured || !supabase) {
        const updated = normalizeProductRow({
          id,
          nombre,
          precio,
          categoria,
          descripcion,
          imagen_url,
          destacado,
        });
        persistDemoProducts((current) =>
          current.map((item) => (String(item.id) === String(id) ? updated : item))
        );
        return { data: updated, error: null };
      }

      const payload = {
        nombre,
        precio,
        categoria: categoria || null,
        descripcion: descripcion || null,
        imagen_url: imagen_url || null,
      };
      if (!schemaWarnings.missingDestacado) {
        payload.destacado = destacado;
      }

      const selectCols = schemaWarnings.missingDestacado
        ? 'id, nombre, precio, descripcion, categoria, imagen_url'
        : 'id, nombre, precio, descripcion, categoria, imagen_url, destacado';

      const { data, error } = await supabase
        .from('productos')
        .update(payload)
        .eq('id', id)
        .select(selectCols);

      if (error) {
        return { error: error.message || 'No se pudo actualizar el producto.' };
      }

      if (!data || data.length === 0) {
        return {
          error:
            'No se pudo actualizar el producto. Verifica tu sesión y las políticas RLS de escritura en Supabase.',
        };
      }

      const normalized = normalizeProductRow(data[0]);
      setProducts((current) =>
        sortByNombre(
          current.map((item) => (String(item.id) === String(id) ? normalized : item))
        )
      );
      return { data: normalized, error: null };
    },
    [persistDemoProducts, schemaWarnings.missingDestacado]
  );

  const toggleFeatured = useCallback(
    async (product) => {
      if (isSupabaseConfigured && schemaWarnings.missingDestacado) {
        return {
          error:
            'Ejecuta supabase/schema.sql para agregar la columna "destacado" a tu tabla productos.',
        };
      }

      const nextValue = !product.destacado;

      if (!isSupabaseConfigured || !supabase) {
        persistDemoProducts((current) =>
          current.map((item) =>
            String(item.id) === String(product.id)
              ? { ...item, destacado: nextValue }
              : item
          )
        );
        return { error: null };
      }

      const { data, error } = await supabase
        .from('productos')
        .update({ destacado: nextValue })
        .eq('id', product.id)
        .select('id, destacado');

      if (error) {
        return { error: error.message || 'No se pudo actualizar el estado destacado.' };
      }

      if (!data || data.length === 0) {
        return {
          error: 'Sin permisos para modificar este producto. Revisa tus políticas RLS.',
        };
      }

      setProducts((current) =>
        current.map((item) =>
          String(item.id) === String(product.id)
            ? { ...item, destacado: nextValue }
            : item
        )
      );
      return { error: null };
    },
    [persistDemoProducts, schemaWarnings.missingDestacado]
  );

  const deleteProduct = useCallback(
    async (id) => {
      if (!isSupabaseConfigured || !supabase) {
        persistDemoProducts((current) =>
          current.filter((item) => String(item.id) !== String(id))
        );
        return { error: null };
      }

      const { data, error } = await supabase
        .from('productos')
        .delete()
        .eq('id', id)
        .select('id');

      if (error) {
        return { error: error.message || 'No se pudo eliminar el producto.' };
      }

      if (!data || data.length === 0) {
        return {
          error: 'No se pudo eliminar el producto. Verifica tus políticas RLS en Supabase.',
        };
      }

      setProducts((current) => current.filter((item) => String(item.id) !== String(id)));
      return { error: null };
    },
    [persistDemoProducts]
  );

  const createCategory = useCallback(
    async (rawName) => {
      const nombre = String(rawName ?? '').trim();
      if (!nombre) return { error: 'Escribe el nombre de la categoría.' };

      const exists = categories.some(
        (cat) => normalizeText(cat.nombre) === normalizeText(nombre)
      );
      if (exists) return { error: `La categoría "${nombre}" ya existe.` };

      if (!isSupabaseConfigured || !supabase) {
        const created = { id: generateLocalId('cat'), nombre };
        persistDemoCategories((current) => [...current, created]);
        return { data: created, error: null };
      }

      if (schemaWarnings.missingCategoriasTable) {
        return {
          error:
            'Primero ejecuta supabase/schema.sql para crear la tabla "categorias" en Supabase.',
        };
      }

      const { data, error } = await supabase
        .from('categorias')
        .insert({ nombre })
        .select('id, nombre')
        .single();

      if (error) {
        return { error: error.message || 'No se pudo crear la categoría.' };
      }

      setCategories((current) =>
        sortByNombre([...current, { id: data.id, nombre: data.nombre }])
      );
      return { data, error: null };
    },
    [categories, persistDemoCategories, schemaWarnings.missingCategoriasTable]
  );

  const renameCategory = useCallback(
    async (category, rawNewName) => {
      const newName = String(rawNewName ?? '').trim();
      const oldName = category.nombre;

      if (!newName) return { error: 'El nombre no puede estar vacío.' };
      if (newName === oldName) return { error: null };

      const exists = categories.some(
        (cat) =>
          String(cat.id) !== String(category.id) &&
          normalizeText(cat.nombre) === normalizeText(newName)
      );
      if (exists) return { error: `Ya existe una categoría llamada "${newName}".` };

      if (!isSupabaseConfigured || !supabase) {
        persistDemoCategories((current) =>
          current.map((cat) =>
            String(cat.id) === String(category.id) ? { ...cat, nombre: newName } : cat
          )
        );
        persistDemoProducts((current) =>
          current.map((item) =>
            item.categoria === oldName ? { ...item, categoria: newName } : item
          )
        );
        return { error: null };
      }

      if (schemaWarnings.missingCategoriasTable) {
        return {
          error: 'Ejecuta supabase/schema.sql para administrar categorías en Supabase.',
        };
      }

      const { data, error } = await supabase
        .from('categorias')
        .update({ nombre: newName })
        .eq('id', category.id)
        .select('id, nombre');

      if (error) {
        return { error: error.message || 'No se pudo renombrar la categoría.' };
      }

      if (!data || data.length === 0) {
        return {
          error: 'No se pudo renombrar la categoría. Verifica tus políticas RLS.',
        };
      }

      const { error: prodError } = await supabase
        .from('productos')
        .update({ categoria: newName })
        .eq('categoria', oldName);

      setCategories((current) =>
        sortByNombre(
          current.map((cat) =>
            String(cat.id) === String(category.id) ? { ...cat, nombre: newName } : cat
          )
        )
      );

      if (prodError) {
        return {
          error:
            'La categoría se renombró, pero no se pudieron actualizar algunos productos asociados.',
        };
      }

      setProducts((current) =>
        current.map((item) =>
          item.categoria === oldName ? { ...item, categoria: newName } : item
        )
      );
      return { error: null };
    },
    [
      categories,
      persistDemoCategories,
      persistDemoProducts,
      schemaWarnings.missingCategoriasTable,
    ]
  );

  const deleteCategory = useCallback(
    async (category) => {
      if (!isSupabaseConfigured || !supabase) {
        persistDemoCategories((current) =>
          current.filter((cat) => String(cat.id) !== String(category.id))
        );
        persistDemoProducts((current) =>
          current.map((item) =>
            item.categoria === category.nombre ? { ...item, categoria: '' } : item
          )
        );
        return { error: null };
      }

      if (schemaWarnings.missingCategoriasTable) {
        return {
          error: 'Ejecuta supabase/schema.sql para administrar categorías en Supabase.',
        };
      }

      const { data, error } = await supabase
        .from('categorias')
        .delete()
        .eq('id', category.id)
        .select('id');

      if (error) {
        return { error: error.message || 'No se pudo eliminar la categoría.' };
      }

      if (!data || data.length === 0) {
        return {
          error: 'No se pudo eliminar la categoría. Verifica tus políticas RLS.',
        };
      }

      const { error: prodError } = await supabase
        .from('productos')
        .update({ categoria: null })
        .eq('categoria', category.nombre);

      setCategories((current) =>
        current.filter((cat) => String(cat.id) !== String(category.id))
      );

      if (prodError) {
        return {
          error:
            'La categoría se eliminó, pero no se pudieron desvincular algunos productos asociados.',
        };
      }

      setProducts((current) =>
        current.map((item) =>
          item.categoria === category.nombre ? { ...item, categoria: '' } : item
        )
      );
      return { error: null };
    },
    [persistDemoCategories, persistDemoProducts, schemaWarnings.missingCategoriasTable]
  );

  const uploadProductImage = useCallback(async (file) => {
    if (!file) return { error: 'No se seleccionó ningún archivo.' };
    if (!file.type || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      return { error: 'Solo se permiten imágenes PNG, JPG, WEBP o GIF.' };
    }

    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
      if (isSupabaseConfigured) {
        return {
          error: 'Configura VITE_CLOUDINARY_CLOUD_NAME y VITE_CLOUDINARY_UPLOAD_PRESET para subir imágenes a Cloudinary.',
        };
      }
      if (file.size > MAX_DEMO_IMAGE_BYTES) {
        return { error: 'En modo demostración la imagen debe pesar menos de 450 KB (o pega una URL). Configura Cloudinary para subir archivos mayores.' };
      }
      try {
        return { url: await fileToDataUrl(file), error: null };
      } catch (err) {
        return { error: err.message };
      }
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return { error: 'La imagen no debe superar los 10 MB.' };
    }

    try {
      const body = new FormData();
      body.append('file', file);
      body.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`,
        { method: 'POST', body }
      );
      const result = await response.json();
      if (!response.ok) {
        return { error: result?.error?.message || 'Cloudinary no pudo subir la imagen. Revisa el upload preset.' };
      }
      if (!result.secure_url) return { error: 'Cloudinary no devolvió una URL segura para la imagen.' };
      return { url: result.secure_url, error: null };
    } catch {
      return { error: 'No se pudo conectar con Cloudinary. Revisa tu conexión y la configuración.' };
    }
  }, []);

  const resetDemoData = useCallback(() => {
    if (isSupabaseConfigured) return;
    const seededProducts = sortByNombre(DEMO_PRODUCTS.map(normalizeProductRow));
    const seededCategories = sortByNombre(DEMO_CATEGORIES);
    writeDemoStorage(DEMO_PRODUCTS_KEY, seededProducts);
    writeDemoStorage(DEMO_CATEGORIES_KEY, seededCategories);
    setProducts(seededProducts);
    setCategories(seededCategories);
  }, []);

  const featuredProducts = useMemo(
    () => products.filter((product) => product.destacado),
    [products]
  );

  const categoryNames = useMemo(() => {
    const map = new Map();
    for (const cat of categories) {
      const trimmed = String(cat.nombre ?? '').trim();
      if (trimmed) map.set(normalizeText(trimmed), trimmed);
    }
    for (const product of products) {
      const trimmed = String(product.categoria ?? '').trim();
      if (trimmed && !map.has(normalizeText(trimmed))) {
        map.set(normalizeText(trimmed), trimmed);
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.localeCompare(b, 'es', { sensitivity: 'base' })
    );
  }, [categories, products]);

  const value = useMemo(
    () => ({
      products,
      featuredProducts,
      categories,
      categoryNames,
      isLoading,
      errorMessage,
      schemaWarnings,
      isDemoMode: !isSupabaseConfigured,
      reload,
      createProduct,
      updateProduct,
      toggleFeatured,
      deleteProduct,
      createCategory,
      renameCategory,
      deleteCategory,
      uploadProductImage,
      resetDemoData,
    }),
    [
      products,
      featuredProducts,
      categories,
      categoryNames,
      isLoading,
      errorMessage,
      schemaWarnings,
      reload,
      createProduct,
      updateProduct,
      toggleFeatured,
      deleteProduct,
      createCategory,
      renameCategory,
      deleteCategory,
      uploadProductImage,
      resetDemoData,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error('useCatalog debe usarse dentro de un CatalogProvider.');
  }
  return context;
}
