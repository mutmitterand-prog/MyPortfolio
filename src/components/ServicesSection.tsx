import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { EN_SERVICES, UI_COPY } from '../i18n/translations';
import { Reveal } from './Reveal';

export function ServicesSection() {
  const { services, language } = usePortfolio();
  const visibleServices = services.filter((s) => !s.hidden);
  const [activeId, setActiveId] = useState<string>(services[0]?.id ?? '');
  const copy = UI_COPY[language].services;

  return (
    <section id="services" className="relative px-3 py-16 md:px-6 md:py-24">
      <Reveal>
        <div className="mx-auto max-w-[1280px] rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/90 px-5 py-14 shadow-[0_24px_60px_-38px_rgba(13,17,23,0.22)] backdrop-blur-md md:px-16 md:py-20">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#57606a]">
                {copy.kicker}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#121212] md:text-5xl">
                {copy.heading}
              </h2>
            </div>
            <p className="text-sm text-[#57606a] md:text-base">
              {visibleServices.length} {copy.countSuffix}
            </p>
          </div>

          {visibleServices.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-[#121212]/20 bg-[#fafafa] p-8 text-center text-sm text-[#57606a]">
              {language === 'en'
                ? 'No services published yet.'
                : 'Aucun service publié pour le moment.'}
            </div>
          ) : (
            <div className="mt-10 divide-y divide-[#121212]/12 border-y border-[#121212]/12 md:mt-14">
              {visibleServices.map((service) => {
                const isOpen = activeId === service.id;
                const enOverride = language === 'en' ? EN_SERVICES[service.id] : undefined;
                const title = enOverride?.title ?? service.title;
                const description = enOverride?.description ?? service.description;

                return (
                  <div key={service.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(isOpen ? '' : service.id)}
                      aria-expanded={isOpen}
                      className={`w-full text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0b90b] ${
                        isOpen
                          ? 'rounded-xl bg-[#161b22] px-5 py-8 text-[#fafafa] shadow-[0_24px_50px_-30px_rgba(13,17,23,0.65)] md:px-8 md:py-10'
                          : 'px-3 py-6 text-[#121212] hover:bg-[#fafafa] md:px-6 md:py-8'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-6">
                        <div className="flex min-w-0 items-baseline gap-4 md:gap-6">
                          <span
                            className={`font-mono text-sm tabular-nums ${
                              isOpen ? 'text-[#f0b90b]' : 'text-[#57606a]'
                            }`}
                          >
                            {service.index}
                          </span>
                          <h3 className="font-display text-xl font-semibold tracking-tight md:text-3xl">
                            {title}
                          </h3>
                        </div>
                        <span
                          className={`grid size-10 shrink-0 place-items-center rounded-full border transition-transform duration-200 ${
                            isOpen
                              ? 'rotate-180 border-white/20 bg-[#1e2026] text-[#f0b90b]'
                              : 'border-[#121212]/15 bg-[#ffffff] text-[#121212]'
                          }`}
                        >
                          <ChevronDown className="size-4" aria-hidden="true" />
                        </span>
                      </div>

                      {isOpen && (
                        <div className="mt-5 pl-8 md:pl-11">
                          <p className="max-w-2xl text-[15px] leading-relaxed text-white/80 md:text-base">
                            {description}
                          </p>
                          <p className="mt-4 font-mono text-xs text-[#f0b90b]">
                            {service.deliverables.join(' · ')}
                          </p>
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
