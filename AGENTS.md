# Reglas y Arquitectura del Proyecto — CJC Creaciones

## 1. Stack y Comandos

- **Frontend:** React 19 + Vite 8 + Tailwind CSS v4 + React Router 8 + `lucide-react`.

- **Backend / Datos:** Supabase (`@supabase/supabase-js`) + Cloudinary (`src/utils/cloudinary.js`).

- **Deploy:** Cloudflare Workers (`public/_headers`, `public/robots.txt`, `public/sitemap.xml`).

- **Scripts:**

  - Desarrollo: `npm run dev`

  - Build + Sitemap: `npm run build` (ejecuta `prebuild` con `scripts/generate-sitemap.js`)

## 2. Mapa Rápido de Archivos (No buscar a ciegas)

- `src/App.jsx` — Rutas principales y layout global (`Header`, `Footer`, `CartDrawer`).

- `src/pages/CatalogPage.jsx` — Home principal (`HeroCarousel`, categorías, `PromotionsSection`).

- `src/pages/AdminPage.jsx` — Panel de administración (mantener aislado / lazy-loaded).

- `src/context/` — Estado global (`CatalogContext.jsx`, `PromotionsContext.jsx`, `ServicesContext.jsx`).

- `src/components/ProductImage.jsx` — Renderizado optimizado de imágenes.

- `src/utils/format.js` — Formateo de precios (RD$) y enlaces de WhatsApp.

- `src/config/store.js` — Configuración general de la tienda.

## 3. Reglas de Ejecución para el Agente

1. **No explores carpetas irrelevantes:** Nunca leas `node_modules/`, `dist/`, `package-lock.json` ni `public/demo/`.

2. **Ediciones quirúrgicas:** Lee solo los archivos directamente implicados antes de editar. No reescribas archivos completos si solo cambian unas líneas.

3. **Rendimiento (Core Web Vitals):**

   - Nunca dejes secciones asíncronas sin placeholder/skeleton de altura fija (evitar CLS).

   - Imágenes above-the-fold: `loading="eager"` y `fetchPriority="high"`. Resto: `loading="lazy"`.

   - Mantén `AdminPage` y dependencias pesadas separadas del bundle inicial.

4. **Verificación obligatoria:** Tras aplicar cambios, ejecuta `npm run build` para confirmar que no hay errores de compilación ni rutas rotas.

5. **Respuestas breves:** Ve directo al código y al resultado; omite explicaciones largas innecesarias.
