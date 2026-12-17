import { Gift, MessageCircle, Sparkles } from 'lucide-react';
import { SERVICES } from '../data/services.js';
import { buildWhatsAppContactUrl } from '../utils/format.js';

const SERVICE_ICONS = {
  gift: Gift,
  message: MessageCircle,
  sparkles: Sparkles,
};

export default function ServicesSection() {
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
        {SERVICES.map((service) => {
          const Icon = SERVICE_ICONS[service.icon] ?? Sparkles;
          const whatsappUrl = buildWhatsAppContactUrl(
            `Hola, quisiera consultar sobre el servicio: ${service.title}.`
          );

          return (
            <article
              key={service.id}
              className="flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-5 transition-colors hover:border-brand-lavender-border hover:bg-[#FDFCFF] sm:p-6"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-lavender-soft text-brand-lavender-dark">
                <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-[#111827]">{service.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-500">
                {service.description}
              </p>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-medium text-[#111827] transition-colors hover:border-[#065F46] hover:bg-[#065F46] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lavender focus-visible:ring-offset-2"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Consultar servicio
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
