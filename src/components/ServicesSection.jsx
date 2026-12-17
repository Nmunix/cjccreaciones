import { MessageCircle, Sparkles } from 'lucide-react';
import ProductImage from './ProductImage.jsx';
import { useServices } from '../context/ServicesContext.jsx';
import { formatPrice, buildWhatsAppContactUrl } from '../utils/format.js';

export default function ServicesSection() {
  const { services, isLoading } = useServices();
  if (!isLoading && services.length === 0) return null;

  return (
    <section
      aria-labelledby="services-heading"
      className="mt-16 border-t border-gray-100 pt-12 sm:mt-20 sm:pt-16"
    >
      <div className="mb-7 max-w-2xl sm:mb-9">
        <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-brand-lavender-dark uppercase">
          Más para tu pedido
        </p>
        <h2
          id="services-heading"
          className="text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl"
        >
          Servicios
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-500 sm:text-base">
          Consulta las opciones disponibles y coordinamos los detalles contigo por WhatsApp.
        </p>
      </div>

      {isLoading && services.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="animate-pulse rounded-2xl border border-gray-100 p-4">
              <div className="aspect-square rounded-xl bg-gray-100" />
              <div className="mt-4 h-4 w-2/3 rounded bg-gray-100" />
              <div className="mt-3 h-3 w-full rounded bg-gray-100" />
              <div className="mt-2 h-3 w-4/5 rounded bg-gray-100" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {services.map((service) => {
            const whatsappUrl = buildWhatsAppContactUrl(
              `Hola, quisiera consultar sobre el servicio: ${service.nombre}.`
            );

            return (
              <article
                key={service.id}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white transition-colors hover:border-brand-lavender-border"
              >
                <div className="aspect-square w-full overflow-hidden bg-[#F9FAFB]">
                  {service.imagen_url ? (
                    <ProductImage
                      src={service.imagen_url}
                      alt={service.nombre}
                      className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-brand-lavender-soft text-brand-lavender-dark">
                      <Sparkles className="h-10 w-10" strokeWidth={1.4} aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className="text-base font-semibold text-[#111827]">{service.nombre}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-500">
                    {service.descripcion || 'Consulta los detalles de este servicio por WhatsApp.'}
                  </p>
                  <p className="mt-4 text-sm font-semibold text-[#111827] tabular-nums">
                    {service.precio === null ? 'Consultar precio' : formatPrice(service.precio)}
                  </p>
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex w-fit items-center gap-2 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Consultar servicio
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
