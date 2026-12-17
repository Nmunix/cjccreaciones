const CLOUDINARY_HOST = /(^|\.)cloudinary\.com$/i;
const TRANSFORMATION_TOKEN = /^(?:a_|b_|c_|dpr_|e_|f_|fl_|g_|h_|if_|l_|o_|q_|r_|t_|u_|w_|x_|y_|z_)/i;

/**
 * Add Cloudinary automatic format/quality and optional width-limiting transforms.
 * Non-Cloudinary, data:, blob: and malformed URLs are returned unchanged.
 */
export function optimizeCloudinaryUrl(url, width = null) {
  if (typeof url !== 'string' || !url || /^(?:blob|data):/i.test(url)) return url;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  if (
    !['http:', 'https:'].includes(parsed.protocol) ||
    !CLOUDINARY_HOST.test(parsed.hostname)
  ) {
    return url;
  }

  const marker = '/upload/';
  const uploadIndex = parsed.pathname.indexOf(marker);
  if (uploadIndex === -1) return url;

  const prefix = parsed.pathname.slice(0, uploadIndex + marker.length);
  const rest = parsed.pathname.slice(uploadIndex + marker.length);
  const segments = rest.split('/');
  const firstSegment = segments[0] ?? '';
  const firstSegmentTokens = firstSegment.split(',').filter(Boolean);
  const hasTransformSegment = firstSegmentTokens.some((token) => TRANSFORMATION_TOKEN.test(token));
  const existingTokens = segments.flatMap((segment) => segment.split(',').filter(Boolean));
  const additions = [];

  if (!existingTokens.includes('f_auto')) additions.push('f_auto');
  if (!existingTokens.includes('q_auto')) additions.push('q_auto');

  if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
    const safeWidth = Math.round(width);
    if (!existingTokens.some((token) => /^w_\d+$/i.test(token))) {
      additions.push(`w_${safeWidth}`);
    }
    if (!existingTokens.includes('c_limit')) additions.push('c_limit');
  }

  if (additions.length === 0) return url;

  if (hasTransformSegment) {
    segments[0] = [...firstSegmentTokens, ...additions].join(',');
  } else {
    segments.unshift(additions.join(','));
  }

  parsed.pathname = `${prefix}${segments.join('/')}`;
  return parsed.toString();
}
