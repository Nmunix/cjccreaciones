import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router';
import { buildSingleProductWhatsAppUrl, buildWhatsAppContactUrl, formatPrice, getDiscountPercent, getEffectivePrice, getValidOffer } from '../utils/format.js';
import ProductImage from './ProductImage.jsx';
import { getProductPath } from '../utils/productUrl.js';
import { getServicePath } from '../utils/serviceUrl.js';

const AUTOPLAY_MS = 6000;

export default function HeroCarousel({ slides = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef(null);

  const count = slides.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const intervalId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(intervalId);
  }, [count, isPaused]);

  if (count === 0) return null;

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % count);
  }

  function handleKeyDown(event) {
    if (count <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
  }

  function handleTouchStart(event) {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event) {
    if (touchStartXRef.current === null || count <= 1) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (deltaX > 45) goPrev();
    else if (deltaX < -45) goNext();
  }

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Productos y servicios destacados"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative mb-10 focus-visible:outline-none sm:mb-14"
    >
      <div className="relative overflow-hidden rounded-2xl border border-brand-lavender-border bg-brand-lavender-soft">
        <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${safeIndex * 100}%)` }}>
          {slides.map((slide, index) => {
            const isService = slide.type === 'servicio';
            const detailPath = isService ? getServicePath(slide) : getProductPath(slide);
            const whatsappUrl = isService
              ? buildWhatsAppContactUrl(`Hola, quisiera consultar sobre el servicio: ${slide.nombre}.`)
              : buildSingleProductWhatsAppUrl(slide, 1);
            const offerPrice = isService ? null : getValidOffer(slide);
            const discountPercent = getDiscountPercent(slide);
            const imageClassName = 'relative order-1 block aspect-[4/3] w-full overflow-hidden bg-[#F4F4F5] md:order-2 md:aspect-auto md:h-[400px] lg:h-[440px]';
            const image = (
              <ProductImage
                src={slide.imagen_url}
                alt=""
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                width={1000}
                iconClassName="h-10 w-10"
                className="transition-transform duration-700 ease-out hover:scale-[1.03]"
              />
            );

            return (
              <div
                key={`${slide.type}-${slide.id}`}
                aria-hidden={index !== safeIndex}
                className="grid w-full shrink-0 grid-cols-1 md:grid-cols-2"
              >
                <div className={imageClassName}>
                  {detailPath ? (
                    <Link to={detailPath} tabIndex={index === safeIndex ? 0 : -1} className="block h-full w-full">{image}</Link>
                  ) : (
                    image
                  )}
                  {offerPrice && <span className="absolute left-4 top-4 rounded-full bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white">-{discountPercent}%</span>}
                </div>

                <div className={`order-2 flex flex-col justify-center p-6 sm:p-8 md:order-1 md:py-10 lg:py-14 ${count > 1 ? 'md:pr-10 md:pl-16 lg:pr-12 lg:pl-20' : 'md:px-10 lg:px-14'}`}>
                  <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-brand-lavender-border bg-white px-3 py-1 text-[11px] font-medium tracking-wider text-gray-600 uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-pink" aria-hidden="true" />
                    <span>
                      {isService
                        ? 'Servicio destacado'
                        : `Destacado${slide.categoria ? ` · ${slide.categoria}` : ''}`}
                    </span>
                  </div>

                  <h2 className="text-2xl leading-tight font-semibold tracking-tight text-[#111827] sm:text-3xl lg:text-4xl">
                    {isService ? (
                      <Link
                        to={detailPath}
                        tabIndex={index === safeIndex ? 0 : -1}
                        className="transition-colors hover:text-brand-lavender focus-visible:outline-none focus-visible:underline"
                      >
                        {slide.nombre}
                      </Link>
                    ) : (
                      slide.nombre
                    )}
                  </h2>

                  {slide.descripcion && (
                    <p className="mt-3 line-clamp-2 max-w-lg text-sm leading-relaxed text-gray-600 sm:line-clamp-3 sm:text-base">
                      {slide.descripcion}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-baseline gap-2 tabular-nums">
                    <p className="text-xl font-semibold text-[#111827] sm:text-2xl">{isService && slide.precio == null ? 'Consultar precio' : formatPrice(isService ? slide.precio : getEffectivePrice(slide))}</p>
                    {offerPrice && <span className="text-sm text-gray-500 line-through">{formatPrice(slide.precio)}</span>}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {!isService && (
                      <Link
                        to={detailPath}
                        tabIndex={index === safeIndex ? 0 : -1}
                        className="inline-flex items-center justify-center rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
                      >
                        Ver producto
                      </Link>
                    )}
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={index === safeIndex ? 0 : -1}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#065F46] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
                      >
                        <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        {isService ? 'Consultar servicio' : 'Pedir por WhatsApp'}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button type="button" onClick={goPrev} aria-label="Destacado anterior" className="absolute top-1/2 left-3 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200/80 bg-white/90 text-[#111827] backdrop-blur-sm transition-colors hover:border-brand-lavender hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender md:inline-flex">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={goNext} aria-label="Siguiente destacado" className="absolute top-1/2 right-3 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200/80 bg-white/90 text-[#111827] backdrop-blur-sm transition-colors hover:border-brand-lavender hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender md:inline-flex">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" onClick={goPrev} aria-label="Anterior" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition-colors hover:border-brand-lavender hover:text-[#111827] md:hidden">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2" role="tablist" aria-label="Elegir destacado">
            {slides.map((slide, index) => {
              const isActive = index === safeIndex;
              return (
                <button
                  key={`${slide.type}-${slide.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Ver ${slide.type === 'servicio' ? 'servicio' : 'producto'}: ${slide.nombre}`}
                  onClick={() => setActiveIndex(index)}
                  className="group inline-flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
                >
                  <span className={`block rounded-full transition-all ${isActive ? 'h-2 w-7 bg-brand-lavender' : 'h-2 w-2 bg-gray-200 group-hover:bg-gray-300'}`} />
                </button>
              );
            })}
          </div>
          <button type="button" onClick={goNext} aria-label="Siguiente" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition-colors hover:border-brand-lavender hover:text-[#111827] md:hidden">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}

/**
 * Placeholder that reserves exactly the same vertical space as the real
 * HeroCarousel (image column + text column + pagination row) so swapping it
 * for the loaded carousel does not shift content (prevents CLS).
 */
export function HeroCarouselSkeleton() {
  return (
    <section aria-hidden="true" className="relative mb-10 sm:mb-14">
      <div className="relative overflow-hidden rounded-2xl border border-brand-lavender-border bg-brand-lavender-soft">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="order-1 block aspect-[4/3] w-full animate-pulse bg-gray-100 md:order-2 md:aspect-auto md:h-[400px] lg:h-[440px]" />
          <div className="order-2 flex flex-col justify-center p-6 sm:p-8 md:order-1 md:py-10 lg:py-14">
            <div className="mb-3 h-6 w-40 animate-pulse rounded-full bg-gray-200" />
            <div className="h-7 w-3/4 animate-pulse rounded bg-gray-200 sm:h-8 lg:h-9" />
            <div className="mt-3 h-4 w-full animate-pulse rounded bg-gray-200" />
            <div className="mt-2 h-4 w-5/6 animate-pulse rounded bg-gray-200" />
            <div className="mt-4 h-7 w-28 animate-pulse rounded bg-gray-200" />
            <div className="mt-6 flex flex-wrap gap-3">
              <div className="h-10 w-36 animate-pulse rounded-lg bg-gray-200" />
              <div className="h-10 w-44 animate-pulse rounded-lg bg-gray-200" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
        <span className="inline-flex h-8 w-8 items-center justify-center">
          <span className="block h-2 w-7 animate-pulse rounded-full bg-gray-200" />
        </span>
        <span className="inline-flex h-8 w-8 items-center justify-center">
          <span className="block h-2 w-2 animate-pulse rounded-full bg-gray-200" />
        </span>
        <span className="inline-flex h-8 w-8 items-center justify-center">
          <span className="block h-2 w-2 animate-pulse rounded-full bg-gray-200" />
        </span>
      </div>
    </section>
  );
}
