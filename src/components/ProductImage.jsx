import { useState } from 'react';
import { ImageOff } from 'lucide-react';

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i;

function getSafeImageUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export default function ProductImage({
  src,
  alt,
  className = '',
  iconClassName = 'h-7 w-7',
  loading = 'lazy',
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const safeSrc = getSafeImageUrl(src);
  const showFallback = !safeSrc || failedSrc === safeSrc;

  if (showFallback) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-[#F9FAFB] text-gray-300 ${className}`}
        role="img"
        aria-label={alt || 'Imagen no disponible'}
      >
        <ImageOff className={iconClassName} strokeWidth={1.5} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(safeSrc)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
