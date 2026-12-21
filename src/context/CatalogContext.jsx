import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "../data/demoProducts.js";
import { isSupabaseConfigured, supabase } from "../lib/supabase.js";
import { normalizeText } from "../utils/format.js";

const DEMO_PRODUCTS_KEY = "cjc_demo_products_v1";
const DEMO_CATEGORIES_KEY = "cjc_demo_categories_v1";
const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_DEMO_IMAGE_BYTES = 450 * 1024;

const CatalogContext = createContext(null);

function slugifyCategory(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function sortByNombre(list) {
  return [...list].sort((a, b) =>
    String(a?.nombre ?? "").localeCompare(String(b?.nombre ?? ""), "es", {
      sensitivity: "base",
    }),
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

const PRODUCT_COLS_FULL =
  "id, nombre, precio, descripcion, categoria, imagen_url, destacado, atributos, imagenes_atributos, precios_atributos, precio_oferta, activo";

function dropProductCols(missing) {
  return PRODUCT_COLS_FULL.split(",")
    .map((column) => column.trim())
    .filter((column) => !missing.has(column))
    .join(", ");
}

// Ejecuta una consulta de productos tolerando columnas faltantes
// (atributos, destacado, imagenes_atributos, precios_atributos) para mantener
// retrocompatibilidad antes de ejecutar la migración en Supabase.
async function runProductSelect(buildQuery, hooks = {}) {
  let result = await buildQuery(PRODUCT_COLS_FULL, new Set());
  const missing = new Set();
  for (let attempt = 0; attempt < 5 && result.error; attempt += 1) {
    let column = null;
    // precios_atributos se chequea ANTES que atributos: el nombre de columna
    // "precios_atributos" contiene a "atributos" como subcadena, por lo que un
    // error de la primera no debe interpretarse erróneamente como de la segunda.
    if (
      isMissingColumnError(result.error, "precios_atributos") &&
      !missing.has("precios_atributos")
    )
      column = "precios_atributos";
    else if (
      isMissingColumnError(result.error, "imagenes_atributos") &&
      !missing.has("imagenes_atributos")
    )
      column = "imagenes_atributos";
    else if (
      isMissingColumnError(result.error, "atributos") &&
      !missing.has("atributos")
    )
      column = "atributos";
    else if (
      isMissingColumnError(result.error, "destacado") &&
      !missing.has("destacado")
    )
      column = "destacado";
    else break;
    missing.add(column);
    if (column === "imagenes_atributos") hooks.onMissingImagenesAtributos?.();
    if (column === "destacado") hooks.onMissingDestacado?.();
    result = await buildQuery(dropProductCols(missing), missing);
  }
  return result;
}

function normalizeProductRow(row) {
  return {
    id: row.id,
    nombre: String(row.nombre ?? "").trim(),
    precio: Number(row.precio) || 0,
    precio_oferta:
      row.precio_oferta == null || row.precio_oferta === ""
        ? null
        : Number(row.precio_oferta),
    descripcion: row.descripcion ?? "",
    categoria: row.categoria ? String(row.categoria).trim() : "",
    imagen_url: row.imagen_url ? String(row.imagen_url).trim() : "",
    destacado: Boolean(row.destacado),
    activo: row.activo !== false,
    atributos:
      row.atributos && typeof row.atributos === "object" ? row.atributos : {},
    imagenes_atributos:
      row.imagenes_atributos && typeof row.imagenes_atributos === "object"
        ? row.imagenes_atributos
        : {},
    precios_atributos:
      row.precios_atributos && typeof row.precios_atributos === "object"
        ? row.precios_atributos
        : {},
  };
}

function isMissingColumnError(error, columnName) {
  const msg = String(error?.message ?? "").toLowerCase();
  return (
    error?.code === "42703" ||
    error?.code === "PGRST204" ||
    msg.includes(columnName.toLowerCase())
  );
}

function isMissingTableError(error, tableName) {
  const msg = String(error?.message ?? "").toLowerCase();
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    (msg.includes("could not find the table") &&
      msg.includes(tableName.toLowerCase())) ||
    (msg.includes("does not exist") && msg.includes(tableName.toLowerCase()))
  );
}

function generateLocalId(prefix) {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error("No se pudo leer el archivo de imagen."));
    reader.readAsDataURL(file);
  });
}

export function CatalogProvider({ children }) {
  const initialDemoProducts = useMemo(
    () =>
      isSupabaseConfigured
        ? []
        : sortByNombre(
            readDemoStorage(DEMO_PRODUCTS_KEY, DEMO_PRODUCTS).map(
              normalizeProductRow,
            ),
          ),
    [],
  );

  const [products, setProducts] = useState(initialDemoProducts);
  const [adminProducts, setAdminProducts] = useState(initialDemoProducts);
  const [categories, setCategories] = useState(() =>
    isSupabaseConfigured
      ? []
      : sortByNombre(readDemoStorage(DEMO_CATEGORIES_KEY, DEMO_CATEGORIES)),
  );
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [isAdminLoading, setIsAdminLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [schemaWarnings, setSchemaWarnings] = useState({
    missingDestacado: false,
    missingCategoriasTable: false,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    let cancelled = false;

    async function loadCatalog() {
      setIsLoading(true);
      setErrorMessage("");
      let missingDestacado = false;
      let missingCategoriasTable = false;

      let productsRes = await runProductSelect(
        (cols, missing) => {
          let query = supabase
            .from("productos")
            .select(cols)
            .eq("activo", true);
          if (!missing.has("destacado")) query = query.eq("destacado", true);
          return query.order("nombre").limit(24);
        },
        { onMissingDestacado: () => { missingDestacado = true; } },
      );

      if (cancelled) return;

      if (productsRes.error) {
        setErrorMessage(
          "No pudimos cargar el catálogo destacado desde Supabase. Verifica la conexión y las políticas de lectura.",
        );
        setProducts([]);
        setCategories([]);
        setSchemaWarnings({ missingDestacado, missingCategoriasTable });
        setIsLoading(false);
        return;
      }

      const loadedProducts = sortByNombre(
        (productsRes.data ?? []).map(normalizeProductRow),
      );

      let categoriesRes = await supabase
        .from("categorias")
        .select("id, nombre, slug, imagen_url, orden")
        .order("orden", { ascending: true });

      if (
        categoriesRes.error &&
        ["slug", "imagen_url", "orden"].some((column) =>
          isMissingColumnError(categoriesRes.error, column),
        )
      ) {
        categoriesRes = await supabase
          .from("categorias")
          .select("id, nombre")
          .order("nombre", { ascending: true });
      }

      if (cancelled) return;

      let loadedCategories = [];
      if (categoriesRes.error) {
        if (isMissingTableError(categoriesRes.error, "categorias"))
          missingCategoriasTable = true;
        const unique = new Set(
          loadedProducts.map((item) => item.categoria).filter(Boolean),
        );
        loadedCategories = sortByNombre(
          [...unique].map((nombre) => ({
            id: nombre,
            nombre,
            slug: slugifyCategory(nombre),
            imagen_url: "",
          })),
        );
      } else {
        loadedCategories = (categoriesRes.data ?? [])
          .map((row) => ({
            id: row.id,
            nombre: String(row.nombre ?? "").trim(),
            slug: String(row.slug || "").trim(),
            imagen_url: String(row.imagen_url || "").trim(),
            orden: Number(row.orden) || 0,
          }))
          .sort(
            (a, b) =>
              a.orden - b.orden || a.nombre.localeCompare(b.nombre, "es"),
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

  const loadAllProducts = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setAdminProducts(products);
      return { data: products, error: null };
    }

    setIsAdminLoading(true);
    try {
      let response = await runProductSelect((cols) =>
        supabase.from("productos").select(cols).order("nombre"),
      );

      if (response.error) return { data: [], error: response.error.message };
      const data = sortByNombre((response.data ?? []).map(normalizeProductRow));
      setAdminProducts(data);
      return { data, error: null };
    } finally {
      setIsAdminLoading(false);
    }
  }, [products]);

  const loadProductsByCategory = useCallback(
    async (categoryName) => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          data: sortByNombre(
            products.filter(
              (product) =>
                product.activo !== false &&
                normalizeText(product.categoria) ===
                  normalizeText(categoryName),
            ),
          ),
          error: null,
        };
      }

      let response = await runProductSelect((cols) =>
        supabase
          .from("productos")
          .select(cols)
          .eq("activo", true)
          .eq("categoria", categoryName)
          .order("nombre"),
      );

      return response.error
        ? { data: [], error: response.error.message }
        : {
            data: sortByNombre((response.data ?? []).map(normalizeProductRow)),
            error: null,
          };
    },
    [products],
  );

  const searchProducts = useCallback(
    async (term) => {
      const clean = String(term ?? "")
        .trim()
        .replace(/[,%()]/g, " ")
        .replace(/\s+/g, " ");
      if (!clean) return { data: [], error: null };

      if (!isSupabaseConfigured || !supabase) {
        const query = normalizeText(clean);
        return {
          data: sortByNombre(
            products.filter(
              (product) =>
                product.activo !== false &&
                (normalizeText(product.nombre).includes(query) ||
                  normalizeText(product.descripcion).includes(query)),
            ),
          ),
          error: null,
        };
      }

      const pattern = `*${clean.replace(/[*\\]/g, "")}*`;
      let response = await runProductSelect((cols) =>
        supabase
          .from("productos")
          .select(cols)
          .eq("activo", true)
          .or(`nombre.ilike.${pattern},descripcion.ilike.${pattern}`)
          .order("nombre")
          .limit(100),
      );

      return response.error
        ? { data: [], error: response.error.message }
        : {
            data: sortByNombre((response.data ?? []).map(normalizeProductRow)),
            error: null,
          };
    },
    [products],
  );

  const loadOfferProducts = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: products.filter(
          (product) =>
            product.activo !== false &&
            Number(product.precio_oferta) > 0 &&
            Number(product.precio_oferta) < Number(product.precio),
        ),
        error: null,
      };
    }

    const response = await supabase
      .from("productos")
      .select(
        "id, nombre, precio, precio_oferta, descripcion, categoria, imagen_url, destacado, atributos, precios_atributos, activo",
      )
      .eq("activo", true)
      .not("precio_oferta", "is", null)
      .order("nombre");

    if (response.error) return { data: [], error: response.error.message };

    return {
      data: sortByNombre(
        (response.data || [])
          .map(normalizeProductRow)
          .filter(
            (product) =>
              Number(product.precio_oferta) > 0 &&
              Number(product.precio_oferta) < Number(product.precio),
          ),
      ),
      error: null,
    };
  }, [products]);

  const getProductById = useCallback(
    async (id) => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          data:
            products.find(
              (product) =>
                String(product.id) === String(id) && product.activo !== false,
            ) || null,
          error: null,
        };
      }

      const response = await supabase
        .from("productos")
        .select(
          "id, nombre, precio, precio_oferta, descripcion, categoria, imagen_url, destacado, atributos, precios_atributos, activo",
        )
        .eq("activo", true)
        .eq("id", id)
        .maybeSingle();

      return response.error
        ? { data: null, error: response.error.message }
        : {
            data: response.data ? normalizeProductRow(response.data) : null,
            error: null,
          };
    },
    [products],
  );

  const reload = useCallback(() => setReloadKey((count) => count + 1), []);

  const persistDemoProducts = useCallback((updater) => {
    setProducts((current) => {
      const next = sortByNombre(updater(current));
      writeDemoStorage(DEMO_PRODUCTS_KEY, next);
      setAdminProducts(next);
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

  const syncProductLists = useCallback((updater) => {
    setAdminProducts((current) => sortByNombre(updater(current)));
    setProducts((current) => {
      const updated = sortByNombre(updater(current));
      return updated.filter((item) => item.activo !== false && item.destacado);
    });
  }, []);

  const createProduct = useCallback(
    async (input) => {
      const nombre = String(input.nombre ?? "").trim();
      const precio = Number(input.precio);
      const precio_oferta =
        input.precio_oferta === "" || input.precio_oferta == null
          ? null
          : Number(input.precio_oferta);
      const categoria = String(input.categoria ?? "").trim();
      const descripcion = String(input.descripcion ?? "").trim();
      const imagen_url = String(input.imagen_url ?? "").trim();
      const destacado = Boolean(input.destacado);
      const activo = input.activo !== false;
      const atributos =
        input.atributos && typeof input.atributos === "object"
          ? input.atributos
          : {};

      if (!nombre) return { error: "El nombre del producto es obligatorio." };
      if (!Number.isFinite(precio) || precio < 0) {
        return { error: "Ingresa un precio válido mayor o igual a 0." };
      }
      if (
        precio_oferta !== null &&
        (!Number.isFinite(precio_oferta) ||
          precio_oferta <= 0 ||
          precio_oferta >= precio)
      ) {
        return {
          error:
            "El precio de oferta debe ser mayor a 0 y menor que el precio normal.",
        };
      }

      if (!isSupabaseConfigured || !supabase) {
        const created = normalizeProductRow({
          id: generateLocalId("demo"),
          nombre,
          precio,
          categoria,
          descripcion,
          imagen_url,
          destacado,
          atributos,
          imagenes_atributos:
            input.imagenes_atributos && typeof input.imagenes_atributos === "object"
              ? input.imagenes_atributos
              : {},
          precios_atributos:
            input.precios_atributos && typeof input.precios_atributos === "object"
              ? input.precios_atributos
              : {},
          precio_oferta,
          activo,
        });
        persistDemoProducts((current) => [...current, created]);
        return { data: created, error: null };
      }

      const imagenes_atributos =
        input.imagenes_atributos && typeof input.imagenes_atributos === "object"
          ? input.imagenes_atributos
          : {};
      const precios_atributos =
        input.precios_atributos && typeof input.precios_atributos === "object"
          ? input.precios_atributos
          : {};
      const basePayload = {
        nombre,
        precio,
        precio_oferta,
        categoria: categoria || null,
        descripcion: descripcion || null,
        imagen_url: imagen_url || null,
        atributos,
        activo,
      };
      if (!schemaWarnings.missingDestacado) basePayload.destacado = destacado;

      const selectCols = schemaWarnings.missingDestacado
        ? "id, nombre, precio, descripcion, categoria, imagen_url, atributos, imagenes_atributos, precios_atributos, precio_oferta"
        : "id, nombre, precio, descripcion, categoria, imagen_url, destacado, atributos, imagenes_atributos, precios_atributos, precio_oferta, activo";

      let payload = { ...basePayload, imagenes_atributos, precios_atributos };
      let { data, error } = await supabase
        .from("productos")
        .insert(payload)
        .select(selectCols)
        .single();

      // Tolerancia: si falta alguna columna nueva (precios_atributos o
      // imagenes_atributos), reintenta sin ella (por si la app se desplegó
      // antes de ejecutar la migración en Supabase).
      const droppedCols = new Set();
      let guard = 0;
      while (error && guard < 4) {
        guard += 1;
        let col = null;
        if (isMissingColumnError(error, "precios_atributos") && !droppedCols.has("precios_atributos")) col = "precios_atributos";
        else if (isMissingColumnError(error, "imagenes_atributos") && !droppedCols.has("imagenes_atributos")) col = "imagenes_atributos";
        else break;
        droppedCols.add(col);
        const retryPayload = { ...payload };
        delete retryPayload[col];
        const retry = await supabase
          .from("productos")
          .insert(retryPayload)
          .select(dropProductCols(droppedCols))
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error)
        return { error: error.message || "No se pudo crear el producto." };

      const normalized = normalizeProductRow(data);
      syncProductLists((current) => [...current, normalized]);
      return { data: normalized, error: null };
    },
    [persistDemoProducts, schemaWarnings.missingDestacado, syncProductLists],
  );

  const updateProduct = useCallback(
    async (id, input) => {
      const nombre = String(input.nombre ?? "").trim();
      const precio = Number(input.precio);
      const precio_oferta =
        input.precio_oferta === "" || input.precio_oferta == null
          ? null
          : Number(input.precio_oferta);
      const categoria = String(input.categoria ?? "").trim();
      const descripcion = String(input.descripcion ?? "").trim();
      const imagen_url = String(input.imagen_url ?? "").trim();
      const destacado = Boolean(input.destacado);
      const activo = input.activo !== false;
      const atributos =
        input.atributos && typeof input.atributos === "object"
          ? input.atributos
          : {};

      if (!nombre) return { error: "El nombre del producto es obligatorio." };
      if (!Number.isFinite(precio) || precio < 0) {
        return { error: "Ingresa un precio válido mayor o igual a 0." };
      }
      if (
        precio_oferta !== null &&
        (!Number.isFinite(precio_oferta) ||
          precio_oferta <= 0 ||
          precio_oferta >= precio)
      ) {
        return {
          error:
            "El precio de oferta debe ser mayor a 0 y menor que el precio normal.",
        };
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
          atributos,
          imagenes_atributos:
            input.imagenes_atributos && typeof input.imagenes_atributos === "object"
              ? input.imagenes_atributos
              : {},
          precios_atributos:
            input.precios_atributos && typeof input.precios_atributos === "object"
              ? input.precios_atributos
              : {},
          precio_oferta,
          activo,
        });
        persistDemoProducts((current) =>
          current.map((item) =>
            String(item.id) === String(id) ? updated : item,
          ),
        );
        return { data: updated, error: null };
      }

      const imagenes_atributos =
        input.imagenes_atributos && typeof input.imagenes_atributos === "object"
          ? input.imagenes_atributos
          : {};
      const precios_atributos =
        input.precios_atributos && typeof input.precios_atributos === "object"
          ? input.precios_atributos
          : {};
      const basePayload = {
        nombre,
        precio,
        precio_oferta,
        categoria: categoria || null,
        descripcion: descripcion || null,
        imagen_url: imagen_url || null,
        atributos,
        activo,
      };
      if (!schemaWarnings.missingDestacado) basePayload.destacado = destacado;

      const selectCols = schemaWarnings.missingDestacado
        ? "id, nombre, precio, descripcion, categoria, imagen_url, atributos, imagenes_atributos, precios_atributos, precio_oferta"
        : "id, nombre, precio, descripcion, categoria, imagen_url, destacado, atributos, imagenes_atributos, precios_atributos, precio_oferta, activo";

      let payload = { ...basePayload, imagenes_atributos, precios_atributos };
      let { data, error } = await supabase
        .from("productos")
        .update(payload)
        .eq("id", id)
        .select(selectCols);

      // Tolerancia: si falta alguna columna nueva (precios_atributos o
      // imagenes_atributos), reintenta sin ella.
      const droppedCols = new Set();
      let guard = 0;
      while (error && guard < 4) {
        guard += 1;
        let col = null;
        if (isMissingColumnError(error, "precios_atributos") && !droppedCols.has("precios_atributos")) col = "precios_atributos";
        else if (isMissingColumnError(error, "imagenes_atributos") && !droppedCols.has("imagenes_atributos")) col = "imagenes_atributos";
        else break;
        droppedCols.add(col);
        const retryPayload = { ...payload };
        delete retryPayload[col];
        const retry = await supabase
          .from("productos")
          .update(retryPayload)
          .eq("id", id)
          .select(dropProductCols(droppedCols));
        data = retry.data;
        error = retry.error;
      }

      if (error)
        return { error: error.message || "No se pudo actualizar el producto." };
      if (!data?.length) {
        return {
          error:
            "No se pudo actualizar el producto. Verifica tu sesión y las políticas RLS de escritura en Supabase.",
        };
      }

      const normalized = normalizeProductRow(data[0]);
      syncProductLists((current) => {
        const exists = current.some((item) => String(item.id) === String(id));
        return exists
          ? current.map((item) =>
              String(item.id) === String(id) ? normalized : item,
            )
          : [...current, normalized];
      });
      return { data: normalized, error: null };
    },
    [persistDemoProducts, schemaWarnings.missingDestacado, syncProductLists],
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
              : item,
          ),
        );
        return { error: null };
      }

      const { data, error } = await supabase
        .from("productos")
        .update({ destacado: nextValue })
        .eq("id", product.id)
        .select("id, destacado");

      if (error)
        return {
          error: error.message || "No se pudo actualizar el estado destacado.",
        };
      if (!data?.length) {
        return {
          error:
            "No se pudo cambiar el estado destacado. Verifica tus políticas RLS.",
        };
      }

      const updatedProduct = { ...product, destacado: nextValue };
      syncProductLists((current) => {
        const exists = current.some(
          (item) => String(item.id) === String(product.id),
        );
        return exists
          ? current.map((item) =>
              String(item.id) === String(product.id) ? updatedProduct : item,
            )
          : [...current, updatedProduct];
      });
      return { error: null };
    },
    [persistDemoProducts, schemaWarnings.missingDestacado, syncProductLists],
  );

  const toggleProductActive = useCallback(
    async (product) => {
      const activo = product.activo === false;

      if (!isSupabaseConfigured || !supabase) {
        persistDemoProducts((current) =>
          current.map((item) =>
            String(item.id) === String(product.id) ? { ...item, activo } : item,
          ),
        );
        return { error: null };
      }

      const { data, error } = await supabase
        .from("productos")
        .update({ activo })
        .eq("id", product.id)
        .select("id, activo");

      if (error) {
        return {
          error:
            error.message ||
            "No se pudo cambiar la disponibilidad del producto. Ejecuta el schema actualizado.",
        };
      }
      if (!data?.length)
        return { error: "No se pudo cambiar la disponibilidad del producto." };

      const updatedProduct = { ...product, activo };
      syncProductLists((current) => {
        const exists = current.some(
          (item) => String(item.id) === String(product.id),
        );
        return exists
          ? current.map((item) =>
              String(item.id) === String(product.id) ? updatedProduct : item,
            )
          : [...current, updatedProduct];
      });
      return { error: null };
    },
    [persistDemoProducts, syncProductLists],
  );

  const deleteProduct = useCallback(
    async (id) => {
      if (!isSupabaseConfigured || !supabase) {
        persistDemoProducts((current) =>
          current.filter((item) => String(item.id) !== String(id)),
        );
        return { error: null };
      }

      const { data, error } = await supabase
        .from("productos")
        .delete()
        .eq("id", id)
        .select("id");

      if (error)
        return { error: error.message || "No se pudo eliminar el producto." };
      if (!data?.length) {
        return {
          error:
            "No se pudo eliminar el producto. Verifica tus políticas RLS en Supabase.",
        };
      }

      syncProductLists((current) =>
        current.filter((item) => String(item.id) !== String(id)),
      );
      return { error: null };
    },
    [persistDemoProducts, syncProductLists],
  );

  const createCategory = useCallback(
    async (rawName, rawImageUrl = "") => {
      const nombre = String(rawName ?? "").trim();
      const imagen_url = String(rawImageUrl ?? "").trim();
      const slug = slugifyCategory(nombre);
      if (!nombre) return { error: "Escribe el nombre de la categoría." };
      if (
        categories.some(
          (cat) => normalizeText(cat.nombre) === normalizeText(nombre),
        )
      ) {
        return { error: `La categoría "${nombre}" ya existe.` };
      }

      if (!isSupabaseConfigured || !supabase) {
        const created = {
          id: generateLocalId("cat"),
          nombre,
          slug,
          imagen_url,
          orden: categories.length,
        };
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
        .from("categorias")
        .insert({
          nombre,
          slug,
          imagen_url: imagen_url || null,
          orden: categories.length,
        })
        .select("id, nombre, slug, imagen_url, orden")
        .single();

      if (error)
        return { error: error.message || "No se pudo crear la categoría." };
      setCategories((current) => sortByNombre([...current, data]));
      return { data, error: null };
    },
    [categories, persistDemoCategories, schemaWarnings.missingCategoriasTable],
  );

  const renameCategory = useCallback(
    async (category, rawNewName, rawImageUrl = category.imagen_url || "") => {
      const newName = String(rawNewName ?? "").trim();
      const imagen_url = String(rawImageUrl ?? "").trim();
      const oldName = category.nombre;
      if (!newName) return { error: "El nombre no puede estar vacío." };
      if (newName === oldName && imagen_url === (category.imagen_url || ""))
        return { error: null };
      if (
        categories.some(
          (cat) =>
            String(cat.id) !== String(category.id) &&
            normalizeText(cat.nombre) === normalizeText(newName),
        )
      ) {
        return { error: `Ya existe una categoría llamada "${newName}".` };
      }

      if (!isSupabaseConfigured || !supabase) {
        persistDemoCategories((current) =>
          current.map((cat) =>
            String(cat.id) === String(category.id)
              ? {
                  ...cat,
                  nombre: newName,
                  slug: slugifyCategory(newName),
                  imagen_url,
                }
              : cat,
          ),
        );
        persistDemoProducts((current) =>
          current.map((item) =>
            item.categoria === oldName ? { ...item, categoria: newName } : item,
          ),
        );
        return { error: null };
      }

      if (schemaWarnings.missingCategoriasTable) {
        return {
          error:
            "Ejecuta supabase/schema.sql para administrar categorías en Supabase.",
        };
      }

      const { data, error } = await supabase
        .from("categorias")
        .update({
          nombre: newName,
          slug: slugifyCategory(newName),
          imagen_url: imagen_url || null,
        })
        .eq("id", category.id)
        .select("id, nombre, slug, imagen_url, orden");

      if (error)
        return { error: error.message || "No se pudo renombrar la categoría." };
      if (!data?.length) {
        return {
          error:
            "No se pudo renombrar la categoría. Verifica tus políticas RLS.",
        };
      }

      const { error: prodError } = await supabase
        .from("productos")
        .update({ categoria: newName })
        .eq("categoria", oldName);

      setCategories((current) =>
        current.map((cat) =>
          String(cat.id) === String(category.id) ? { ...cat, ...data[0] } : cat,
        ),
      );

      if (prodError) {
        return {
          error:
            "La categoría se renombró, pero no se pudieron actualizar algunos productos asociados.",
        };
      }

      syncProductLists((current) =>
        current.map((item) =>
          item.categoria === oldName ? { ...item, categoria: newName } : item,
        ),
      );
      return { error: null };
    },
    [
      categories,
      persistDemoCategories,
      persistDemoProducts,
      schemaWarnings.missingCategoriasTable,
      syncProductLists,
    ],
  );

  const deleteCategory = useCallback(
    async (category) => {
      if (!isSupabaseConfigured || !supabase) {
        persistDemoCategories((current) =>
          current.filter((cat) => String(cat.id) !== String(category.id)),
        );
        persistDemoProducts((current) =>
          current.map((item) =>
            item.categoria === category.nombre
              ? { ...item, categoria: "" }
              : item,
          ),
        );
        return { error: null };
      }

      if (schemaWarnings.missingCategoriasTable) {
        return {
          error:
            "Ejecuta supabase/schema.sql para administrar categorías en Supabase.",
        };
      }

      const { data, error } = await supabase
        .from("categorias")
        .delete()
        .eq("id", category.id)
        .select("id");

      if (error)
        return { error: error.message || "No se pudo eliminar la categoría." };
      if (!data?.length) {
        return {
          error:
            "No se pudo eliminar la categoría. Verifica tus políticas RLS.",
        };
      }

      await supabase
        .from("productos")
        .update({ categoria: null })
        .eq("categoria", category.nombre);

      setCategories((current) =>
        current.filter((cat) => String(cat.id) !== String(category.id)),
      );
      syncProductLists((current) =>
        current.map((item) =>
          item.categoria === category.nombre
            ? { ...item, categoria: "" }
            : item,
        ),
      );
      return { error: null };
    },
    [
      persistDemoCategories,
      persistDemoProducts,
      schemaWarnings.missingCategoriasTable,
      syncProductLists,
    ],
  );

  const uploadProductImage = useCallback(async (file) => {
    if (!(file instanceof File))
      return { error: "Selecciona un archivo de imagen válido." };
    if (!file.type.startsWith("image/"))
      return { error: "El archivo debe ser una imagen." };
    if (file.size > MAX_IMAGE_BYTES)
      return { error: "La imagen supera el límite de 10 MB." };

    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
      if (!isSupabaseConfigured && file.size <= MAX_DEMO_IMAGE_BYTES) {
        try {
          return { url: await fileToDataUrl(file), error: null };
        } catch {
          return { error: "No se pudo leer el archivo de imagen." };
        }
      }
      return {
        error:
          "Configura VITE_CLOUDINARY_CLOUD_NAME y VITE_CLOUDINARY_UPLOAD_PRESET para subir imágenes.",
      };
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        return {
          error:
            result?.error?.message ||
            "Cloudinary no pudo subir la imagen. Revisa el upload preset.",
        };
      }
      if (!result.secure_url) {
        return {
          error: "Cloudinary no devolvió una URL segura para la imagen.",
        };
      }
      return { url: result.secure_url, error: null };
    } catch {
      return {
        error:
          "No se pudo conectar con Cloudinary. Revisa tu conexión y la configuración.",
      };
    }
  }, []);

  const resetDemoData = useCallback(() => {
    if (isSupabaseConfigured) return;
    const seededProducts = sortByNombre(DEMO_PRODUCTS.map(normalizeProductRow));
    const seededCategories = sortByNombre(DEMO_CATEGORIES);
    writeDemoStorage(DEMO_PRODUCTS_KEY, seededProducts);
    writeDemoStorage(DEMO_CATEGORIES_KEY, seededCategories);
    setProducts(seededProducts);
    setAdminProducts(seededProducts);
    setCategories(seededCategories);
  }, []);

  const featuredProducts = useMemo(
    () =>
      products.filter(
        (product) => product.destacado && product.activo !== false,
      ),
    [products],
  );

  const categoryNames = useMemo(() => {
    const map = new Map();
    for (const cat of categories) {
      const trimmed = String(cat.nombre ?? "").trim();
      if (trimmed) map.set(normalizeText(trimmed), trimmed);
    }
    for (const product of adminProducts) {
      const trimmed = String(product.categoria ?? "").trim();
      if (trimmed && !map.has(normalizeText(trimmed)))
        map.set(normalizeText(trimmed), trimmed);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.localeCompare(b, "es", { sensitivity: "base" }),
    );
  }, [categories, adminProducts]);

  const value = useMemo(
    () => ({
      products,
      adminProducts,
      featuredProducts,
      categories,
      categoryNames,
      isLoading,
      isAdminLoading,
      errorMessage,
      schemaWarnings,
      isDemoMode: !isSupabaseConfigured,
      reload,
      loadAllProducts,
      loadProductsByCategory,
      searchProducts,
      loadOfferProducts,
      getProductById,
      createProduct,
      updateProduct,
      toggleFeatured,
      toggleProductActive,
      deleteProduct,
      createCategory,
      renameCategory,
      deleteCategory,
      uploadProductImage,
      resetDemoData,
    }),
    [
      products,
      adminProducts,
      featuredProducts,
      categories,
      categoryNames,
      isLoading,
      isAdminLoading,
      errorMessage,
      schemaWarnings,
      reload,
      loadAllProducts,
      loadProductsByCategory,
      searchProducts,
      loadOfferProducts,
      getProductById,
      createProduct,
      updateProduct,
      toggleFeatured,
      toggleProductActive,
      deleteProduct,
      createCategory,
      renameCategory,
      deleteCategory,
      uploadProductImage,
      resetDemoData,
    ],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context)
    throw new Error("useCatalog debe usarse dentro de un CatalogProvider.");
  return context;
}
