import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/

const SUPABASE_URL = process.env.VITE_SUPABASE_URL?.trim();

function supabaseOrigin(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.origin : null;
  } catch {
    return null;
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      // Warm up the Supabase connection (used for the initial catalog fetch)
      // as soon as possible. Cloudinary preconnect lives statically in
      // index.html; this plugin only injects Supabase when it is configured
      // at build time (the origin is environment-specific).
      name: 'inject-runtime-preconnect',
      transformIndexHtml(html) {
        const origin = supabaseOrigin(SUPABASE_URL);
        if (!origin) return html;
        return html.replace(
          '</head>',
          `    <link rel="preconnect" href="${origin}" crossorigin />\n  </head>`,
        );
      },
    },
  ],
  server: {
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      output: {
        // Split the giant single `vendor` chunk into stable, cacheable,
        // independently-downloadable vendor chunks. This improves HTTP/2
        // multiplexing, long-term caching (app code changes far more often
        // than these libraries) and keeps each parsed chunk smaller.
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return undefined;
          if (id.includes('lucide-react')) return 'icons-vendor';
          if (id.includes('@supabase')) return 'supabase-vendor';
          if (id.includes('react-router') || id.includes('@remix-run')) {
            return 'router-vendor';
          }
          if (
            id.includes('react-dom') ||
            id.includes('/react/') ||
            id.includes('scheduler')
          ) {
            return 'react-vendor';
          }
          return 'vendor';
        },
      },
    },
  },
});
