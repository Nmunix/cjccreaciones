function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function publicToken(id) {
  const mask = (1n << 64n) - 1n;
  let hash = 14695981039346656037n;
  for (const character of String(id ?? '')) {
    hash ^= BigInt(character.codePointAt(0));
    hash = (hash * 1099511628211n) & mask;
  }
  return hash.toString(36);
}

function productPath(product) {
  const name = slugify(product.nombre) || 'producto';
  return `/producto/${encodeURIComponent(`${name}-${publicToken(product.id)}`)}`;
}

function xmlEscape(value) {
  return String(value).replace(/[<>&'\"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character]);
}

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  const urls = new Set([`${origin}/`]);
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const supabaseKey = env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const endpoint = new URL('/rest/v1/productos?select=id,nombre', supabaseUrl);
      const response = await fetch(endpoint, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      });
      if (response.ok) {
        const products = await response.json();
        for (const product of products) {
          if (product?.id != null && product?.nombre) {
            urls.add(`${origin}${productPath(product)}`);
          }
        }
      }
    } catch {
      // If the catalog is unavailable, still serve a valid sitemap with the homepage.
    }
  }

  const entries = [...urls]
    .map((url) => `  <url><loc>${xmlEscape(url)}</loc></url>`)
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
