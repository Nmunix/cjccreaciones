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
    {
      // Inline the (small) extracted CSS into the document head so there is no
      // render-blocking stylesheet request. This removes the ~150 ms
      // "render-blocking resources" cost reported by Lighthouse.
      name: 'inline-critical-css',
      apply: 'build',
      enforce: 'post',
      generateBundle(_output, bundle) {
        const cssEntries = Object.entries(bundle).filter(
          ([name, asset]) => name.endsWith('.css') && asset.type === 'asset',
        );
        if (cssEntries.length === 0) return;

        const css = cssEntries
          .map(([, asset]) => asset.source)
          .join('\n');
        const html = bundle['index.html'];
        if (!html) return;

        let htmlStr =
          typeof html.source === 'string'
            ? html.source
            : html.source.toString();
        htmlStr = htmlStr.replace(/<link[^>]*rel="stylesheet"[^>]*>/gi, '');
        htmlStr = htmlStr.replace(
          '</head>',
          `<style data-inlined-css>${css}</style>\n  </head>`,
        );
        html.source = htmlStr;

        // NOTE: do NOT delete the .css assets from the bundle. Vite code-splits
        // CSS per async chunk (e.g. the lazy `/admin` AdminPage chunk), and those
        // chunks still <link rel="stylesheet"> their CSS at runtime. If we remove
        // the file here, that request 404s and Cloudflare's SPA fallback returns
        // index.html (text/html), triggering
        //   "Refused to apply style … MIME type ('text/html') is not a supported
        //    stylesheet MIME type".
        // Inlining into <head> removes the *render-blocking* initial request; the
        // real .css files stay in dist/assets/ so async chunks can load them with
        // the correct text/css MIME type.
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
        // than libs) and keeps each parsed chunk smaller.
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
