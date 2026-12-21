import { useEffect, useMemo } from 'react';
import { ArrowLeft, MessageCircle, Sparkles } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import ProductImage from '../components/ProductImage.jsx';
import { STORE_CONFIG } from '../config/store.js';
import { useServices } from '../context/ServicesContext.jsx';
import { getServicePath, getServiceSlug, getServicePublicToken } from '../utils/serviceUrl.js';
import { buildWhatsAppContactUrl, formatPrice } from '../utils/format.js';

function ServiceDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-8 h-4 w-36 rounded bg-gray-100" />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-14">
        <div className="aspect-square w-full rounded-2xl bg-gray-100" />
        <div className="space-y-4 py-2">
          <div className="h-8 w-3/4 rounded bg-gray-100" />
          <div className="h-7 w-32 rounded bg-gray-100" />
          <div className="my-6 h-px bg-gray-100" />
          <div className="h-4 w-full rounded bg-gray-100" />
          <div className="h-4 w-5/6 rounded bg-gray-100" />
          <div className="h-4 w-2/3 rounded bg-gray-100" />
        </div>
      </div>
    </div>
  );
}

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { services, isLoading, error } = useServices();

  const service = useMemo(
    () => services.find((item) => {
      if (item.activo === false) return false;
      const token = getServicePublicToken(item.id);
      return (
        getServiceSlug(item) === slug ||
        String(item.id) === String(slug) ||
        String(slug).endsWith(`-${token}`)
      );
    }),
    [services, slug]
  );

  useEffect(() => {
    if (!service) return undefined;

    document.title = `${service.nombre} — ${STORE_CONFIG.name}`;

    const meta = document.querySelector('meta[name="description"]');
    const originalDescription = meta?.getAttribute('content') ?? '';
    const rawDescription =
      service.descripcion?.trim() ||
      `Consulta el servicio ${service.nombre} de ${STORE_CONFIG.name}.`;
    const description = rawDescription.replace(/\s+/g, ' ').slice(0, 300);
    meta?.setAttribute('content', description);

    return () => {
      meta?.setAttribute('content', originalDescription);
    };
  }, [service]);

  if (service && slug !== getServiceSlug(service)) {
    return <Navigate to={getServicePath(service)} replace />;
  }

  const whatsappUrl = service
    ? buildWhatsAppContactUrl(`Hola, quisiera consultar sobre el servicio: ${service.nombre}.`)
    : null;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <nav aria-label="Navegación" className="mb-6 sm:mb-8">
        <button
          type="button"
          onClick={() => navigate('/categoria/servicios')}
          className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-gray-500 transition-colors hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a Servicios
        </button>
      </nav>

      {isLoading ? (
        <ServiceDetailSkeleton />
      ) : !service ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-[#F9FAFB] px-6 py-20 text-center">
          <h1 className="text-lg font-semibold text-[#111827]">
            Servicio no encontrado
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-gray-500">
            {error ||
              'Es posible que este servicio haya sido desactivado o que el enlace no sea válido.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/categoria/servicios"
              className="rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
            >
              Ver servicios
            </Link>
            <Link
              to="/"
              className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:bg-gray-50"
            >
              Ir al inicio
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 items-start gap-8 md:grid-cols-2 lg:gap-14">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-gray-100 bg-[#F9FAFB]">
            {service.imagen_url ? (
              <ProductImage
                src={service.imagen_url}
                alt={service.nombre}
                loading="eager"
                iconClassName="h-12 w-12"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-brand-lavender-soft text-brand-lavender-dark">
                <Sparkles className="h-12 w-12" strokeWidth={1.4} aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="min-w-0 break-words [overflow-wrap:anywhere] flex flex-col md:sticky md:top-24">
            <span className="mb-2 text-xs font-medium tracking-wider text-gray-500 uppercase">
              Servicio
            </span>

            <h1 className="text-2xl leading-tight font-semibold tracking-tight text-[#111827] sm:text-3xl lg:text-4xl">
              {service.nombre}
            </h1>

            <div className="mt-4 flex items-baseline gap-2 tabular-nums">
              <p className="text-2xl font-semibold text-[#111827]">
                {service.precio === null ? 'Consultar precio' : formatPrice(service.precio)}
              </p>
            </div>

            <div className="my-6 h-px bg-gray-100" />

            <div className="text-sm leading-relaxed whitespace-pre-line text-gray-600 sm:text-base">
              {service.descripcion?.trim() || 'Sin descripción disponible.'}
            </div>

            <div className="mt-8">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#065F46] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Consultar este servicio por WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
