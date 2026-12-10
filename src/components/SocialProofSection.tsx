import { Quote } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { UI_COPY } from '../i18n/translations';
import { Reveal } from './Reveal';

function getInitials(name: string): string {
  const cleaned = name.replace(/[\[\]]/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function SocialProofSection() {
  const { timeline, testimonials, profile, language } = usePortfolio();
  const copy = UI_COPY[language].social;
  const visibleTimeline = timeline.filter((step) => !step.hidden);
  const visibleTestimonials = testimonials.filter((item) => !item.hidden);

  return (
    <section id="parcours" className="relative px-3 pt-16 md:px-6 md:pt-24">
      <div className="mx-auto max-w-[1280px] space-y-12">
        {/* Parcours & Formation Timeline */}
        {profile.showTimeline && (
          <Reveal>
            <div className="rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/90 px-5 py-14 shadow-[0_24px_60px_-38px_rgba(13,17,23,0.22)] backdrop-blur-md md:px-16 md:py-20">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#57606a]">
                    {copy.timelineKicker}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#121212] md:text-5xl">
                    {copy.timelineHeading}
                  </h2>
                </div>
                <p className="text-sm text-[#57606a] md:text-base">{copy.timelineSub}</p>
              </div>

              {visibleTimeline.length === 0 ? (
                <div className="mt-10 rounded-2xl border border-dashed border-[#121212]/20 bg-[#fafafa] p-8 text-center text-sm text-[#57606a]">
                  {language === 'en'
                    ? 'No timeline entries published yet.'
                    : 'Aucune étape publiée pour le moment.'}
                </div>
              ) : (
                <div className="mt-10 grid gap-6 md:grid-cols-3">
                  {visibleTimeline.map((step, idx) => (
                    <article
                      key={step.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#121212]/10 bg-[#fafafa]/95 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#f0b90b]/55 hover:bg-[#ffffff] hover:shadow-[0_20px_45px_-30px_rgba(13,17,23,0.28)]"
                    >
                      <div>
                        <div className="flex items-center justify-between font-mono text-xs">
                          <span className="font-semibold text-[#0d1117] tabular-nums">
                            {step.period}
                          </span>
                          <span className="text-[#57606a] tabular-nums">0{idx + 1}</span>
                        </div>
                        <h3 className="mt-4 font-display text-lg font-bold leading-snug text-[#121212]">
                          {step.title}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-[#57606a]">{step.organization}</p>
                        <p className="mt-3 text-sm leading-relaxed text-[#121212]/75">
                          {step.summary}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        )}

        {/* Testimonials Grid */}
        {profile.showTestimonials && (
          <Reveal>
            <div className="rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/90 px-5 py-14 shadow-[0_24px_60px_-38px_rgba(13,17,23,0.22)] backdrop-blur-md md:px-16 md:py-20">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#57606a]">
                    {copy.testimonialsKicker}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#121212] md:text-5xl">
                    {copy.testimonialsHeading}
                  </h2>
                </div>
                <p className="text-sm text-[#57606a]">{copy.testimonialsSub}</p>
              </div>

              {visibleTestimonials.length === 0 ? (
                <div className="mt-10 rounded-2xl border border-dashed border-[#121212]/20 bg-[#fafafa] p-8 text-center text-sm text-[#57606a]">
                  {language === 'en'
                    ? 'No testimonials published yet.'
                    : 'Aucun témoignage publié pour le moment.'}
                </div>
              ) : (
                <div className="mt-10 grid gap-6 md:grid-cols-3">
                  {visibleTestimonials.map((item) => (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#121212]/10 bg-[#fafafa]/95 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#f0b90b]/55 hover:bg-[#ffffff] hover:shadow-[0_20px_45px_-30px_rgba(13,17,23,0.28)]"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-[#57606a]">
                            {item.projectContext}
                          </span>
                          <Quote className="size-4 text-[#f0b90b]" aria-hidden="true" />
                        </div>
                        <p className="mt-4 text-[15px] leading-relaxed text-[#121212]/85">
                          « {item.quote} »
                        </p>
                      </div>

                      <div className="mt-6 flex items-center gap-3 border-t border-[#121212]/10 pt-4">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#0d1117] font-mono text-xs font-bold text-[#f0b90b]">
                          {getInitials(item.author)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#121212]">{item.author}</p>
                          <p className="truncate text-xs text-[#57606a]">{item.roleAndCompany}</p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
