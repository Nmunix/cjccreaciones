# CJC Creaciones — Catálogo Web Minimalista

Catálogo de productos moderno, rápido y adaptable a móviles construido con **React**, **Vite**, **Tailwind CSS v4**, **Lucide React** y **Supabase**, con carrito lateral y envío de pedidos por **WhatsApp**.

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

3. Completa tus variables en `.env`:

   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-anon-publica
   VITE_WHATSAPP_NUMBER=18095551234
   VITE_CURRENCY_SYMBOL=RD$
   ```

   También puedes editar el nombre de la tienda, el número de WhatsApp y la moneda en `src/config/store.js`.

4. Asegúrate de que tu tabla `productos` en Supabase exista y tenga lectura pública (RLS `SELECT`). Tienes el script de referencia en `supabase/schema.sql`.

5. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

## Despliegue en Cloudflare Pages

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variables:** añade `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=22` (y opcionalmente `VITE_WHATSAPP_NUMBER` y `VITE_CURRENCY_SYMBOL`).
