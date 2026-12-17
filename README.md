# CJC Creaciones — Catálogo Web (SPA)

Catálogo de productos moderno, minimalista y adaptable a móviles construido como una **SPA (Single Page Application)** con **React 19**, **React Router 8**, **Vite 8**, **Tailwind CSS v4**, **Lucide React** y **Supabase**, con carrusel hero de destacados, carrito lateral, pedidos por **WhatsApp** y **panel de administración**.

## Funcionalidades

- **Logo oficial SVG** (`public/BrandLogo.svg`) integrado con los colores de marca (`#988BE6` y `#FE7DB6`) y el logotipo vectorial.
- **Carrusel Hero de destacados:** mezcla productos y servicios marcados como `destacado` desde el panel de administración (con reproducción automática, flechas, indicadores y soporte táctil).
- **Búsqueda y filtro dropdown:** barra de búsqueda sin distinción de acentos y menú desplegable (`<select>`) de categorías.
- **Tarjetas del catálogo (2 columnas en móvil, 3 en tablet, 4 en escritorio):** botón **Pedir por WhatsApp** seguido del botón compacto **`+`** (solo ícono) para añadir al carrito.
- **Navegación SPA independiente:**
  - `/` — Catálogo principal y carrusel hero.
  - `/producto/:slug` — Página independiente con slug legible del nombre y sufijo opaco estable; el ID numérico de Supabase no se expone. Enlaces antiguos por ID redirigen al slug canónico.
- **Productos recomendados:** ordena artículos relacionados por categoría, términos compartidos en nombre/descripción y cercanía de precio; usa solo los productos del catálogo (no requiere un servicio externo ni IA).
- **Sección de servicios** debajo del catálogo con cards de imagen, precio opcional, descripción y consulta por WhatsApp; se administra desde su propia pestaña en `/admin`.
  - `/admin` — Panel de administración protegido con **Supabase Auth** para crear, editar y eliminar productos y servicios, marcar ambos como destacados del carrusel, subir imágenes a Cloudinary y administrar categorías.
- **Carrito lateral persistente** en `localStorage` con checkout estructurado vía `https://wa.me/` y apertura animada.
- **Transiciones sutiles entre rutas** con respeto a `prefers-reduced-motion`; tipografía de sistema para evitar solicitudes externas de fuentes.

## Requisitos

- Node.js `>= 22.12.0` (requerido por Vite 8 y `@supabase/supabase-js` v2.120+).

## Configuración rápida

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea tu archivo `.env` a partir de `.env.example` (ya está incluido en `.gitignore`):

   ```bash
   cp .env.example .env
   ```

3. Completa tus variables en `.env` (obtén tu **Project URL** y **Publishable key** `sb_publishable_...` en **Supabase → Project Settings → API Keys** o el botón **Connect**):

   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_tu-clave-publica
VITE_CLOUDINARY_CLOUD_NAME=tu-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=tu-upload-preset
   VITE_WHATSAPP_NUMBER=18095551234
   VITE_CURRENCY_SYMBOL=RD$
   ```

   También puedes editar el nombre de la tienda, el número de WhatsApp y la moneda en `src/config/store.js`.

4. Configura Supabase:
   - Ejecuta `supabase/schema.sql` en el **SQL Editor** de Supabase (crea/actualiza `productos` con la columna `destacado`, crea `categorias` y `servicios`, habilita RLS y permisos para los datos del catálogo; las imágenes se gestionan en Cloudinary).
   - En **Cloudinary → Settings → Upload → Upload presets**, crea un preset de subida con modo **Unsigned**. Restringe formatos a JPG/PNG/WEBP/GIF, fija un tamaño máximo (el cliente limita 10 MB), asigna una carpeta dedicada y desactiva sobrescrituras. Copia el cloud name y nombre del preset a las variables indicadas. Las imágenes se suben directamente a Cloudinary y `productos.imagen_url` guarda su URL segura. Nunca pongas una API secret en variables `VITE_`.
   - En **Supabase → Authentication → Users → Add user**, crea tu usuario administrador (correo y contraseña).
   - En **Authentication → Sign In / Providers**, **desactiva** el registro público (*Allow new users to sign up*) y crea solo las cuentas de administrador necesarias. La política RLS actual permite escritura a usuarios autenticados; no añadas cuentas que no deban administrar el catálogo.

5. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

## Despliegue en Cloudflare Pages

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variables:** añade `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `NODE_VERSION=22` (y opcionalmente `VITE_WHATSAPP_NUMBER` y `VITE_CURRENCY_SYMBOL`).
- **Rutas SPA:** No agregues un archivo `404.html` en `public/` ni una regla `/* /index.html 200` en `_redirects`; Cloudflare Pages detecta automáticamente la SPA y sirve `index.html` para `/producto/:slug` y `/admin`.
