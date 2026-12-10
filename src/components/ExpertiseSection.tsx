import { usePortfolio } from '../context/PortfolioContext';
import { EN_EXPERTISE, UI_COPY } from '../i18n/translations';
import { Reveal } from './Reveal';

export function ExpertiseSection() {
  const { expertise, language } = usePortfolio();
  const visibleDomains = expertise.filter((d) => !d.hidden);
  const copy = UI_COPY[language].expertise;

  return (
    <section id="experience" className="relative px-3 md:px-6">
      <Reveal>
        <div className="mx-auto max-w-[1280px] overflow-hidden rounded-[20px] border border-white/10 bg-[#0d1117] px-5 py-16 text-[#fafafa] md:px-16 md:py-24">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#f0b90b]">
                {copy.kicker}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#fafafa] md:text-5xl">
                {copy.heading}
              </h2>
            </div>
            <p className="text-base text-white/75 md:text-xl">
              {visibleDomains.length} {copy.countSuffix}
            </p>
          </div>

          {visibleDomains.length === 0 ? (
            <div className="mt-12 rounded-2xl border border-dashed border-white/20 bg-[#161b22] p-8 text-center text-sm text-white/65">
              {language === 'en'
                ? 'No expertise domains published yet.'
                : 'Aucun domaine d’expertise publié pour le moment.'}
            </div>
          ) : (
            <ul className="mt-12 divide-y divide-white/10 border-t border-white/10 md:mt-14">
              {visibleDomains.map((domain) => {
                const enDomain = language === 'en' ? EN_EXPERTISE[domain.index] : undefined;
                return (
                  <li
                    key={domain.index}
                    className="group flex flex-col gap-2 px-2 py-6 transition-colors duration-200 hover:bg-[#161b22] md:flex-row md:items-center md:justify-between md:px-4 md:py-8"
                  >
                    <div className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-2">
                      <h3 className="font-display text-lg font-semibold text-[#fafafa] md:text-2xl">
                        {enDomain?.title ?? domain.title}
                      </h3>
                      <p className="mt-1 text-sm text-white/65 md:text-base">
                        {enDomain?.summary ?? domain.summary}
                      </p>
                    </div>
                    <span className="font-mono text-base font-semibold tabular-nums text-white/50 transition-colors group-hover:text-[#f0b90b] md:text-lg">
                      {domain.index}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Reveal>
    </section>
  );
}
