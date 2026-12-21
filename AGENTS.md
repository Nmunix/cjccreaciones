# Reglas y Arquitectura del Proyecto — CJC Creaciones

## 1. Stack y Comandos

- **Frontend:** React 19 + Vite 8 + Tailwind CSS v4 + React Router 8 + `lucide-react`.
- **Backend / Datos:** Supabase (`@supabase/supabase-js`) + Cloudinary (`src/utils/cloudinary.js`).
- **Deploy:** Cloudflare (estáticos en `dist`, `public/_headers`, `public/robots.txt`, `public/sitemap.xml`).
- **Scripts:**
  - Desarrollo: `npm run dev`
  - Build + Sitemap: `npm run build` (ejecuta `prebuild` -> `node scripts/generate-sitemap.js` y luego `vite build`).

## 2. Mapa Rápido de Archivos (No buscar a ciegas)

- `src/App.jsx` — Rutas principales y layout global (`Header`, `Footer`, `CartDrawer`). Rutas públicas clave: `/`, `/producto/:slug`, `/categoria/:slug` (`slug === 'servicios'` muestra servicios; `slug === 'ofertas'` ofertas), `/ofertas`, `/buscar`, `/promocion/:slug`, `/servicio/:slug`, `/admin`.
- `src/pages/CatalogPage.jsx` — Home principal (`HeroCarousel`, tarjetas de categorías, `PromotionsSection`). NO hay grilla general de todos los productos en Home; el catálogo se navega por categorías, búsqueda, ofertas, promociones y Hero.
- `src/pages/CategoryPage.jsx` — Página de categoría, `/ofertas` y sección de servicios. Usa `loadProductsByCategory` / `loadOfferProducts` y redirige slugs alias al slug canónico (`getCategoryPath`).
- `src/pages/ProductDetailPage.jsx` — Detalle de producto con variantes (`key={product.id}`). Lee SOLO `products` de `CatalogContext` (no llama a `loadAllProducts` en público).
- `src/components/ProductDetailModal.jsx` — Modal de detalle con la MISMA lógica de variantes (`variants.js`, `variantImage.js`, `variantPrice.js`). Mantener sincronizado con `ProductDetailPage`.
- `src/components/PromotionsSection.jsx` y `src/pages/PromotionPage.jsx` — Banners activos y página de promoción (`destino_tipo`: `categoria`, `ofertas`, `productos`/`producto`). Slugs con `slugify` de `categoryUrl.js` y solo promociones `activa !== false`.
- `src/context/CatalogContext.jsx` — Datos de productos y categorías.
- `src/context/PromotionsContext.jsx`, `src/context/ServicesContext.jsx` — Promociones y servicios.
- `src/utils/variants.js` — Reglas puras compartidas de atributos/variantes, saneo de huérfanos y opciones limpias.
- `src/utils/categoryUrl.js` — `slugify`, `slugifyCategory`, `getCategorySlug`, `getCategoryPath` (compartido con el sitemap).
- `src/utils/productUrl.js` / `src/utils/serviceUrl.js` — Slug + `publicToken` y rutas de detalle de productos/servicios.
- `src/utils/price.js` — `getValidOffer`, `getEffectivePrice`, `getDiscountPercent` (sin dependencias; evita ciclos de imports).
- `src/utils/variantPrice.js` / `src/utils/variantImage.js` — Precio e imagen por variante Array válida.
- `src/utils/format.js` — `formatPrice` (RD$), `normalizeText` (sin acentos/minúsculas), mensajes y URLs de WhatsApp. Re-exporta `price.js` para compatibilidad de imports.
- `src/hooks/useCart.js` y `src/components/CartDrawer.jsx` — Estado del carrito (`localStorage`) y drawer lateral.
- `src/components/ProductImage.jsx` — Renderizado seguro y optimizado de imágenes (Cloudinary).
- `src/pages/AdminPage.jsx` — Panel de administración (mantener lazy-loaded y separado del bundle público).
- `src/components/admin/ProductFormModal.jsx` — Formulario de producto en Admin (atributos JSON y variantes).
- `scripts/generate-sitemap.js` — Generador ESM de `public/sitemap.xml` en `prebuild`.

## 3. Reglas de Negocio y Arquitectura (NO romper / evitar regresiones)

### 3.1 Fuente de datos: catálogo público completo vs. Hero vs. Admin

1. **`products` (de `CatalogContext` / `useCatalog()`) = Catálogo PÚBLICO COMPLETO: TODOS los productos con `activo !== false`, sin importar `destacado`.**
   - `loadCatalog()` carga TODOS los activos desde Supabase (paginado de 1000 en 1000, orden `nombre`, `id`), **sin `.eq("destacado", true)` y sin `.limit(24)`**. Filtra `activo !== false` en JS (tolera `null` y columna faltante).
   - Nunca recortes `products` a solo destacados (ni en estado inicial demo, ni en sincronizaciones tras crear/editar/eliminar). En demo `products` inicial y tras mutaciones también es exclusivamente `activo !== false`.
2. **`featuredProducts` = `products.filter(p => p.destacado && p.activo !== false)`** -> usar **SOLO** para el `HeroCarousel` (`CatalogPage`). `destacado` significa "Mostrar en el carrusel Hero", NUNCA "único visible en la tienda".
3. **`adminProducts` = TODOS los productos (activos e inactivos)** cargados por `loadAllProducts()` para `/admin` (`AdminPage` los consume como `adminProducts: products`). **Nunca uses `adminProducts` como fuente pública** ni hagas `adminProducts.length > 0 ? adminProducts : products` en tienda pública. Tampoco llames `loadAllProducts()` desde páginas públicas.
4. **Métodos públicos de `CatalogContext`** (`loadProductsByCategory`, `searchProducts`, `loadOfferProducts`, `getProductById`) se resuelven sobre `products` (fuente única de activos):
   - Solo excluyen `activo === false`; **jamás filtran por `destacado`**.
   - `loadProductsByCategory` compara `normalizeText(product.categoria)` (sin distinguir mayúsculas ni acentos).
   - `searchProducts` busca por palabras normalizadas (`normalizeText`) en nombre, descripción y categoría, sin corte de 100 ítems.
   - `getProductById` devuelve productos activos completos (con `imagenes_atributos` y `precios_atributos`).
5. **Promociones y `PromotionsManager`:**
   - Los banners públicos solo muestran promociones `activa !== false` (`PromotionsSection`), y `PromotionPage` igualmente solo resuelve promociones activas.
   - `PromotionsManager` selecciona productos desde `products` (todos los activos -> incluye no destacados).
   - Enlace de promoción con `slugify(promotion.titulo)` de `src/utils/categoryUrl.js` compartido entre `PromotionsSection` y `PromotionPage`.
6. **`categoryNames` y `categories`:** `categoryNames` combina `categories` + categorías presentes en `adminProducts` y `products` normalizadas con `normalizeText`. `CategoryPage` tiene respaldo si la categoría existe en productos activos aunque falte fila en `categorias`. Conteos públicos (`SearchResultsPage`, `CategoryPage`) usan los productos activos resultantes de esas consultas.
7. **Compatibilidad de columnas Supabase:** las lecturas pasan por `runProductSelect` (tolera faltantes de `precios_atributos`, `imagenes_atributos`, `precio_oferta`, `atributos`, `destacado`, `activo` en ese orden de prioridad porque `*_atributos` contiene la subcadena `atributos`). `isMissingColumnError` exige que el mensaje mencione la columna. Paginación por `.range(...)` para no cortar en 1000 filas.

### 3.2 Atributos fijos (string) vs. Variantes seleccionables (Array)

1. **Valor `string` (primitivo no vacío, ej. `{"Marca": "CRUBEC", "Contenido": "60 ml"}`) = Especificación fija:**
   - Solo texto informativo en pantalla (`getFixedSpecs` -> `formatAttributeName(key): value`), sin botones, sin pills, sin dropdown.
   - Etiquetas de atributos/especificaciones (en `ProductDetailPage` y `ProductDetailModal`): SIN clase CSS `capitalize`. `formatAttributeName` usa solo `charAt(0).toUpperCase() + slice(1)` (respeta `ñ`, `á`, `é`, `í`, `ó`, `ú`); no uses regex `\b\w` ni `capitalize` CSS que producen `"TamañO"`.
   - Nunca pide foto ni precio propio. Nunca aparece en la caja de variantes del admin.
   - Nunca entra en `imagenes_atributos` ni en `precios_atributos`.
   - Nunca entra en `options` de detalle, ni en `opciones` del carrito, ni en paréntesis de atributos del mensaje de WhatsApp.
2. **Valor `Array` (ej. `{"Color": ["Blanco", "Roja"]}`) = Variante seleccionable:**
   - `getVariantGroups` devuelve solo arreglos con al menos 1 opción no vacía (`values` normalizados a strings únicos sin espacios extremos).
   - En UI pública con foto en al menos una opción válida (`getImageVariantGroups`):
     - Contenedor horizontal: `flex flex-nowrap ... overflow-x-auto` dentro de columna con `min-w-0` (para que scrollee de verdad).
     - **Una sola miniatura por valor del array** (la foto propia de la variante o fallback a `product.imagen_url`); NO agregues una miniatura extra de "portada" que duplique foto y estados activos.
     - Activo con **un solo borde**: `border-2` + `border-brand-lavender`. Sin doble anillo `ring-*` + `border`. Inactivo `border-gray-200`.
   - En UI pública sin imágenes (Array sin fotos válidas): pills de texto limpios (`flex flex-wrap gap-2` con `rounded-full border`). Lo mismo aplica aunque el array tenga 1 sola opción (es variante Array, NO spec string).
3. **Saneo en Admin (`ProductFormModal.jsx`) y persistencia (`CatalogContext.jsx`):**
   - El formulario muestra la caja "Imágenes y precios por variante" **únicamente si `variantGroups.length > 0`** (si el JSON solo tiene strings o `{}`, la caja se oculta por completo). Durante JSON temporalmente inválido al teclear se conservan los últimos grupos válidos para no parpadear.
   - Al guardar en `ProductFormModal`: se valida el JSON recién parseado (no se usa estado atrasado de `useEffect`), valores de texto son specs y valores Array variantes, se normaliza `atributos = normalizeAttributes(parsed)` y se calcula `imagenes_atributos = cleanVariantImages(...)` y `precios_atributos = cleanVariantPrices(...)`. Esto elimina claves huérfanas de strings fijos, grupos eliminados u opciones quitadas.
   - Defensa adicional en `CatalogContext` (`createProduct`, `updateProduct` y `normalizeProductRow`): vuelve a aplicar `normalizeAttributes` + `cleanVariantImages` + `cleanVariantPrices` antes de enviar a Supabase/demo y al normalizar filas leídas. Así filas viejas con huérfanos tampoco los usan.
4. **`variantPrice.js` y `variantImage.js` validan contra `atributos` Array:**
   - Solo consultan `precios_atributos[key]` / `imagenes_atributos[key]` si `key` es un Array válido de `atributos` y el valor elegido está en `values`.
   - `variantPrice.js` ignora `""` y `null` antes de `Number()` (evita `Number("") === 0` = RD$ 0 gratis accidental). Precios de variante válidos son numéricos finitos `>= 0`; si la opción no tiene precio propio usa `getEffectivePrice(product)` (oferta válida `precio_oferta` o `precio`).
   - `getProductMinVariantPrice` / `getProductDisplayPrice` / `hasVariantPrices` calculan el mínimo realmente alcanzable entre opciones válidas (para `"Desde RD$ X"` en `ProductCard`).
   - Siempre dependencias unidireccionales: `price.js` <- `variantPrice.js` <- `format.js`. **No reintroducir import circular `format.js` <-> `variantPrice.js`.**
   - El badge `-%` y el precio tachado solo se muestran en detalle cuando el `unitPrice` actual coincide con la oferta (`showOfferStrike`), para no poner `-20%` sobre una variante más cara.

### 3.3 Carrito y WhatsApp

1. **Sincronización de selección en detalle (`ProductDetailPage`, `ProductDetailModal`):**
   - Estado único `options` inicializado con `getDefaultVariantOptions(product)` (primer valor de cada grupo Array no vacío).
   - Al cambiar `options[key]`, se recalculan en el mismo render: `getVariantImage(product, options)` (foto principal), `getVariantPrice(product, options)` (precio), `buildSingleProductWhatsAppUrl(product, quantity, options)` (WhatsApp directo) y el `cartItem` correspondiente (`buildCartKey`).
2. **Identidad de línea de carrito (`useCart.js`):**
   - `buildCartKey(productId, opciones)` = `${productId}:${JSON.stringify(opcionesOrdenadasPorClave)}` (claves ordenadas, sin valores vacíos). Nunca compares `JSON.stringify` crudo de objetos con orden arbitrario.
   - `addItem` usa `resolveVariantOptions(product, opciones, { withDefaults: true })`: `opciones` guardadas en el ítem tienen **solo variantes Array válidas** (si se llama quick-add sin opciones se usa la opción por defecto de cada grupo).
   - Variantes distintas del mismo producto (ej. 2 Blanco a RD$15 y 1 Rojo a RD$30) -> **dos líneas separadas** con `cartKey` distinta; añadir la misma variante otra vez -> suma cantidad (máx. 99) en la misma línea.
   - Cada ítem guarda `precio` = precio unitario de variante (`getVariantPrice`), `imagen_url` = foto de variante (`getVariantImage` o portada) y `precio_original` de referencia. `readStoredCart` normaliza y fusiona duplicados antiguos por `cartKey`.
3. **Render y totales:**
   - En `CartDrawer.jsx` el `<li>` usa **`key={item.cartKey ?? item.id}`** (nunca `key={item.id}`, que se repite entre variantes). `onUpdateQuantity`/`onRemoveItem` reciben `item.cartKey`.
   - `totalPrice` del carrito = suma de `item.precio * item.cantidad`. `CartDrawer` lo formatea con `formatPrice(totalPrice)` y pasa los mismos `items` a `buildWhatsAppUrl`.
   - `buildWhatsAppMessage(items)` en `format.js` **calcula el total sumando las líneas** (`qty * unitPrice` con el `precio` unitario de cada ítem) para que el `*Total: ...*` del mensaje coincida exactamente con el total del carrito. **Nunca vuelvas al párrafo único con `(qtyx nombre ...)` entre paréntesis.**
   - **Formato obligatorio multilínea de WhatsApp** (`\n` en el texto; `encodeURIComponent` en `buildWhatsAppContactUrl` los codifica como `%0A`):
     ```text
     Hola, me gustaría realizar el siguiente pedido:

     • *1x* Cartulina (Color: Azul) — RD$20.00
     • *2x* Cartulina (Color: Blanco) — RD$30.00 (RD$15.00 c/u)
     • *1x* Silicona Líquida 30ml — RD$35.00

     *Total: RD$85.00*

     ¡Gracias!
     ```
     - Cada ítem en su propia línea empezando con `• *${qty}x* ${nombre}`. Si tiene variantes elegidas (`item.opciones`, solo Arrays válidos, nunca specs string) van entre paréntesis tras un espacio: ` (Color: Azul)` (varios grupos separados por `, `).
     - Después va ` — ${formatPrice(lineTotal)}` (em dash `—`, subtotal `unit * qty`) y, **solo si `qty > 1`**, ` (${formatPrice(unit)} c/u)` al final. Para `qty === 1` NO se añade `(c/u)` ni paréntesis vacíos de variantes.
     - Línea en blanco (`\n`) tras el saludo antes de la primera viñeta (saludo + `\n\n` + ítems), ítems unidos por `\n`, línea en blanco antes de `*Total: ${formatPrice(total)}*` (negrita cubre `Total:` y el monto formateado con `formatPrice`, p. ej. `RD$85.00` sin espacio extra) y cierre con `¡Gracias!`.
   - `buildSingleProductWhatsAppUrl(product, quantity, options)` filtra `options` a variantes Array válidas elegidas (`withDefaults: false`) y usa `getVariantPrice` para el precio unitario; reutiliza `buildWhatsAppUrl`/`buildWhatsAppMessage` con una única línea (`precio` = precio unitario, `cantidad` = cantidad), por lo que comparte exactamente el mismo formato limpio multilínea y codificación `%0A`. Las tarjetas/Hero que llaman sin `options` muestran precio base efectivo y mensaje con ese mismo precio.

### 3.4 Sitemap (`scripts/generate-sitemap.js` y `public/robots.txt`)

1. `npm run build` ejecuta `prebuild` que genera `public/sitemap.xml` (luego Vite lo copia a `dist/sitemap.xml`). `public/robots.txt` referencia su `Sitemap:`.
2. **URLs permitidas:**
   - `/` (prioridad 1.0), `/ofertas`, `/categoria/servicios`.
   - Productos **SOLO activos (`activo !== false`)** mediante `getProductPath` (nunca inactivos, nunca `/admin`).
   - Servicios **SOLO activos** mediante `getServicePath`.
   - Categorías activas `getCategoryPath(category)` de `categorias` y categorías presentes en productos activos pero no registradas en `categorias` (`getCategoryPath({ nombre })`), sin duplicar las ya cubiertas por categoría registrada.
   - Promociones con `activa !== false` mediante `/promocion/${slugify(titulo)}`.
3. **Fuente única de slugs/tokens:** el script es Node ESM e **importa directamente** `getProductPath` de `src/utils/productUrl.js`, `getServicePath` de `src/utils/serviceUrl.js` y `getCategoryPath`/`slugify` de `src/utils/categoryUrl.js`. **No dupliques a mano `slugify` ni `publicToken`** en scripts (eso desincroniza URLs del sitemap con la SPA).
4. Lectura REST de Supabase con paginación (`limit`/`offset` de 1000) y filtrado `activo !== false` en JS. Si faltan credenciales o falla Supabase, devuelve listas vacías sin romper el build (útil para builds de preview/CI).
5. En `CategoryPage` mantén la redirección canónica (`<Navigate ... replace />`) alineada con `getCategoryPath` para que las URLs del sitemap respondan directamente sin redirección ni "Categoría no encontrada".

## 4. Reglas de Ejecución para el Agente

1. **No explores carpetas irrelevantes:** Nunca leas `node_modules/`, `dist/`, `package-lock.json` ni `public/demo/`.
2. **Ediciones quirúrgicas:** Lee solo los archivos directamente implicados antes de editar. No reescribas archivos completos si solo cambian unas líneas. Reutiliza los helpers puros de `src/utils/` en vez de duplicar lógica en componentes.
3. **Rendimiento (Core Web Vitals):**
   - Nunca dejes secciones asíncronas sin placeholder/skeleton de altura fija (evitar CLS).
   - Imágenes above-the-fold: `loading="eager"` y `fetchPriority="high"`. Resto: `loading="lazy"`.
   - Mantén `AdminPage` y `ProductFormModal` separados/lazy en chunks de Admin; las utilidades puras de `src/utils/` son pequeñas y compartidas.
4. **Verificación obligatoria:** Tras aplicar cambios, ejecuta `npm run build` para confirmar que compila sin errores ni advertencias rotas (y que `generate-sitemap.js` corre limpio). Si pruebas funciones de `src/utils/format.js` en Node sin Vite, recuerda que `config/store.js` usa `import.meta.env` (usa `vite` `ssrLoadModule` o helpers puros como `price.js`/`variants.js` directamente en Node).
5. **Respuestas breves:** Ve directo al código y al resultado; omite explicaciones largas innecesarias (salvo cuando el usuario pida informe de auditoría).
