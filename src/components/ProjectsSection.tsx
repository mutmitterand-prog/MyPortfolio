import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Film,
  Globe,
  ImageIcon,
  MessageSquareHeart,
  Palette,
  Play,
  Server,
  Wallet,
  X,
} from 'lucide-react';
import { type ProjectItem } from '../config/portfolioConfig';
import { usePortfolio } from '../context/PortfolioContext';
import { useBodyScrollLock } from '../hooks/usePortfolioHooks';
import { Reveal } from './Reveal';
import { UI_COPY } from '../i18n/translations';
import {
  cleanBracketValue,
  formatProjectBadge,
  formatProjectTitle,
  resolveVideoSource,
} from '../utils/mediaPlayer';

type FilterTab = 'all' | 'real' | 'exploration';

type ProjectPreviewCopy = (typeof UI_COPY)[keyof typeof UI_COPY]['projects']['preview'];

function CustomArchitecturalPreview({
  project,
  preview,
}: {
  project: ProjectItem;
  preview: ProjectPreviewCopy;
}) {
  if (project.visualType === 'interactive') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-[#0d1117] p-6 text-[#fafafa]">
        <div className="flex items-center justify-between font-mono text-xs text-[#f0b90b]">
          <span>{preview.interactiveBadge}</span>
          <span>FR · EN · TR</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#161b22] p-3.5">
            <div className="flex items-center justify-between">
              <span className="size-8 rounded-full bg-[#f0b90b]/20 text-center font-mono text-xs leading-8 text-[#f0b90b]">
                P1
              </span>
              <span className="font-mono text-[10px] text-[#00FF00]">
                {preview.interactiveVerified}
              </span>
            </div>
            <p className="mt-2.5 text-xs font-semibold text-[#fafafa]">
              {preview.interactiveProfile}
            </p>
            <p className="mt-1 text-[11px] text-white/60">{preview.interactiveOnboarding}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#1e2026] p-3.5">
            <MessageSquareHeart className="size-6 text-[#FFA500]" aria-hidden="true" />
            <p className="mt-3 text-xs font-semibold text-[#fafafa]">
              {preview.interactiveMessaging}
            </p>
            <p className="mt-1 text-[11px] text-white/60">{preview.interactiveTranslation}</p>
          </div>
        </div>
        <p className="font-display text-sm font-medium text-white/80">
          {preview.interactiveFooter}
        </p>
      </div>
    );
  }

  if (project.visualType === 'branding') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-[#121212] p-6 text-[#fafafa]">
        <div className="flex items-center justify-between font-mono text-xs text-[#f0b90b]">
          <span>{preview.brandBadge}</span>
          <span>01 — 04</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="flex aspect-square flex-col justify-between rounded-lg border border-white/15 bg-[#1e2026] p-3">
            <span className="size-5 rounded-full bg-[#f0b90b]" />
            <span className="font-mono text-[10px] text-white/70">#f0b90b</span>
          </div>
          <div className="flex aspect-square flex-col justify-between rounded-lg border border-white/15 bg-[#0d1117] p-3">
            <Palette className="size-5 text-[#FFA500]" aria-hidden="true" />
            <span className="font-mono text-[10px] text-white/70">#0d1117</span>
          </div>
          <div className="flex aspect-square flex-col justify-between rounded-lg border border-white/15 bg-[#fafafa] p-3 text-[#121212]">
            <span className="font-display text-lg font-bold">Aa</span>
            <span className="font-mono text-[10px] text-[#57606a]">Poppins</span>
          </div>
        </div>
        <p className="font-display text-sm font-medium text-white/80">
          {preview.brandFooter}
        </p>
      </div>
    );
  }

  if (project.visualType === 'infra') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-[#0d1117] p-6 text-[#fafafa]">
        <div className="flex items-center justify-between font-mono text-xs text-[#00FF00]">
          <span>{preview.infraBadge}</span>
          <span>TLS 1.3</span>
        </div>
        <div className="space-y-2.5 font-mono text-xs">
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#161b22] px-3 py-2">
            <span className="flex items-center gap-2 text-white/80">
              <Globe className="size-3.5 text-[#f0b90b]" aria-hidden="true" />
              SPF / DKIM / DMARC
            </span>
            <span className="text-[#00FF00]">{preview.infraPass}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#161b22] px-3 py-2">
            <span className="flex items-center gap-2 text-white/80">
              <Server className="size-3.5 text-[#FFA500]" aria-hidden="true" />
              {preview.infraSmtp}
            </span>
            <span className="text-[#f0b90b]">99.9%</span>
          </div>
        </div>
        <p className="font-display text-sm font-medium text-white/80">
          {preview.infraFooter}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#161b22] p-6 text-[#fafafa]">
      <div className="flex items-center justify-between font-mono text-xs text-[#FFA500]">
        <span>{preview.fintechBadge}</span>
        <span>{preview.fintechCurrencies}</span>
      </div>
      <div className="rounded-xl border border-white/10 bg-[#0d1117] p-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs text-white/70">
            <Wallet className="size-4 text-[#f0b90b]" aria-hidden="true" />
            {preview.fintechGateways}
          </span>
          <span className="font-mono text-xs text-[#00FF00]">{preview.fintechWebhook}</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
          <div className="rounded bg-[#1e2026] px-2 py-1.5 text-center text-white/85">XOF / XAF</div>
          <div className="rounded bg-[#1e2026] px-2 py-1.5 text-center text-white/85">USD / EUR</div>
          <div className="rounded bg-[#1e2026] px-2 py-1.5 text-center text-[#f0b90b]">API REST</div>
        </div>
      </div>
      <p className="font-display text-sm font-medium text-white/80">
        {preview.fintechFooter}
      </p>
    </div>
  );
}

export function ProjectsSection() {
  const { projects, language, isConfiguredUrl, notify } = usePortfolio();
  const copy = UI_COPY[language].projects;
  const [filter, setFilter] = useState<FilterTab>('all');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [modalMediaTab, setModalMediaTab] = useState<'video' | 'image'>('video');

  const visibleProjects = projects.filter((p) => !p.hidden);
  const filteredProjects = visibleProjects.filter((p) =>
    filter === 'all' ? true : p.category === filter
  );

  const selectedProject =
    selectedIndex !== null && filteredProjects[selectedIndex]
      ? filteredProjects[selectedIndex]
      : null;

  useEffect(() => {
    setModalMediaTab('video');
  }, [selectedProject?.id]);

  useBodyScrollLock(Boolean(selectedProject));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedIndex === null || filteredProjects.length === 0) return;
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredProjects.length
        );
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredProjects.length) % filteredProjects.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, filteredProjects.length]);

  const handleOpenProjectUrl = (url: string) => {
    if (isConfiguredUrl(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    notify(
      language === 'en'
        ? 'Project demo link coming soon.'
        : 'Lien de démonstration bientôt disponible.'
    );
  };

  return (
    <section id="work" className="relative px-3 pt-12 md:px-6 md:pt-16">
      <div className="mx-auto max-w-[1280px] rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/90 px-5 py-14 shadow-[0_24px_60px_-38px_rgba(13,17,23,0.22)] backdrop-blur-md md:px-16 md:py-20">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#57606a]">
              {copy.kickerPrefix} · {visibleProjects.length} {copy.kickerSuffix}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#121212] md:text-5xl">
              {copy.heading}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label={copy.heading}
            className="inline-flex w-fit items-center gap-1 rounded-full bg-[#f0f0f0] p-1"
          >
            {(
              [
                { id: 'all', label: copy.tabAll },
                { id: 'real', label: copy.tabReal },
                { id: 'exploration', label: copy.tabExploration },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(tab.id);
                    setSelectedIndex(null);
                  }}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0d1117] text-[#fafafa]'
                      : 'text-[#121212]/70 hover:text-[#121212]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Editorial Bento Grid */}
        {filteredProjects.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[#121212]/20 bg-[#fafafa] p-10 text-center text-sm text-[#57606a]">
            {language === 'en'
              ? 'No projects published in this category yet.'
              : 'Aucun projet publié dans cette catégorie pour le moment.'}
          </div>
        ) : (
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {filteredProjects.map((project, idx) => {
            const hasImage = Boolean(project.image && !failedImages[project.id]);
            const videoSource = resolveVideoSource(project.videoUrl);
            const hasVideo = videoSource.kind !== 'none';
            const isFeatured = idx === 0 && filteredProjects.length > 2;
            const displayTitle = formatProjectTitle(project.title);
            const displayBadge = formatProjectBadge(project.placeholderTag, project.title, idx);
            const cleanYear = cleanBracketValue(project.yearPlaceholder);
            const rawCatLabel = (project.categoryLabel ?? '').trim();
            const displayCategory =
              !rawCatLabel || rawCatLabel === 'Projet réel' || rawCatLabel === 'Exploration'
                ? project.category === 'real'
                  ? copy.catReal
                  : copy.catExploration
                : rawCatLabel;

            return (
              <Reveal
                key={project.id}
                delayMs={Math.min(idx * 45, 180)}
                className={isFeatured ? 'md:col-span-2' : ''}
              >
                <article className="group flex h-full flex-col justify-between rounded-2xl border border-[#121212]/10 bg-[#fafafa]/95 p-3 transition-all duration-200 hover:-translate-y-1 hover:border-[#f0b90b]/55 hover:bg-[#ffffff] hover:shadow-[0_24px_50px_-30px_rgba(13,17,23,0.32)]">
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`flex h-full w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0b90b] ${
                      isFeatured ? 'flex-col md:grid md:grid-cols-[1.25fr_1fr] md:gap-6' : 'flex-col'
                    }`}
                  >
                    <div
                      className={`relative w-full overflow-hidden rounded-xl bg-[#0d1117] ${
                        isFeatured ? 'aspect-[4/3] md:h-full md:min-h-[300px]' : 'aspect-[4/3]'
                      }`}
                    >
                      {hasImage ? (
                        <img
                          src={project.image}
                          alt={displayTitle}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                        />
                      ) : videoSource.kind === 'html5' ? (
                        <video
                          src={videoSource.src}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                        />
                      ) : (
                        <CustomArchitecturalPreview project={project} preview={copy.preview} />
                      )}
                      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-[#0d1117]/80 to-transparent p-3.5 text-xs font-medium text-[#fafafa]">
                        <span className="truncate font-mono text-[#f0b90b]">{displayBadge}</span>
                        <span className="shrink-0 font-mono text-[11px]">
                          {displayCategory}
                          {cleanYear ? ` · ${cleanYear}` : ''}
                        </span>
                      </div>

                      {hasVideo && (
                        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-[#f0b90b]/60 bg-[#0d1117]/85 px-3 py-1 font-mono text-[11px] font-semibold text-[#f0b90b] shadow-lg backdrop-blur-xs">
                          <Play className="size-3 fill-current" aria-hidden="true" />
                          <span>{copy.videoBadge}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between px-2 pb-2 pt-5 md:py-4">
                      <div>
                        <div className="flex items-start justify-between gap-4">
                          <h3
                            className={`font-display font-semibold leading-snug tracking-tight text-[#121212] ${
                              isFeatured ? 'text-xl md:text-2xl' : 'text-lg md:text-xl'
                            }`}
                          >
                            {displayTitle}
                          </h3>
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-[#121212]/15 bg-[#ffffff] text-[#121212] transition-colors group-hover:bg-[#0d1117] group-hover:text-[#f0b90b]">
                            <ArrowUpRight className="size-4" aria-hidden="true" />
                          </span>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-[#57606a]">
                          {project.summary}
                        </p>

                        {isFeatured && (
                          <ul className="mt-5 space-y-1.5 border-t border-[#121212]/10 pt-4">
                            {project.deliverables.map((d) => (
                              <li key={d} className="flex items-center gap-2 text-xs text-[#121212]/80">
                                <Check className="size-3.5 shrink-0 text-[#0d1117]" aria-hidden="true" />
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <p className="mt-4 border-t border-[#121212]/10 pt-3 font-mono text-xs text-[#57606a]">
                        {project.tags.join(' · ')}
                      </p>
                    </div>
                  </button>
                </article>
              </Reveal>
            );
          })}
        </div>
        )}
      </div>

      {/* Project Detail Lightbox Modal with Prev/Next */}
      {selectedProject && selectedIndex !== null && (() => {
        const modalHasImage = Boolean(selectedProject.image && !failedImages[selectedProject.id]);
        const modalVideo = resolveVideoSource(selectedProject.videoUrl);
        const modalHasVideo = modalVideo.kind !== 'none';
        const showVideoInModal = modalHasVideo && (modalMediaTab === 'video' || !modalHasImage);
        const modalBadge = formatProjectBadge(
          selectedProject.placeholderTag,
          selectedProject.title,
          selectedIndex
        );
        const modalTitle = formatProjectTitle(selectedProject.title);
        const rawCat = (selectedProject.categoryLabel ?? '').trim();
        const modalCat =
          !rawCat || rawCat === 'Projet réel' || rawCat === 'Exploration'
            ? selectedProject.category === 'real'
              ? copy.catReal
              : copy.catExploration
            : rawCat;
        const cleanClient = cleanBracketValue(selectedProject.clientPlaceholder, '—');
        const cleanYear = cleanBracketValue(selectedProject.yearPlaceholder, '—');
        const cleanUrl = cleanBracketValue(selectedProject.projectUrlPlaceholder, '');

        return (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalTitle}
          onClick={() => setSelectedIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1117]/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#161b22] p-6 text-[#fafafa] shadow-2xl md:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#f0b90b]">
                  {modalBadge} · {modalCat}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#fafafa]">
                  {modalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label={copy.close}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#1e2026] text-[#fafafa] transition-colors hover:bg-[#f0b90b] hover:text-[#0d1117]"
              >
                <X className="size-5" />
              </button>
            </div>

            {modalHasVideo && modalHasImage && (
              <div className="mt-4 inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0d1117] p-1">
                <button
                  type="button"
                  onClick={() => setModalMediaTab('video')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    modalMediaTab === 'video'
                      ? 'bg-[#f0b90b] text-[#0d1117]'
                      : 'text-white/75 hover:text-[#fafafa]'
                  }`}
                >
                  <Film className="size-3.5" aria-hidden="true" />
                  <span>{copy.viewVideo}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalMediaTab('image')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    modalMediaTab === 'image'
                      ? 'bg-[#f0b90b] text-[#0d1117]'
                      : 'text-white/75 hover:text-[#fafafa]'
                  }`}
                >
                  <ImageIcon className="size-3.5" aria-hidden="true" />
                  <span>{copy.viewImage}</span>
                </button>
              </div>
            )}

            <div className="mt-4 aspect-[16/9] overflow-hidden rounded-xl border border-white/10 bg-[#0d1117]">
              {showVideoInModal ? (
                modalVideo.kind === 'iframe' ? (
                  <iframe
                    src={modalVideo.src}
                    title={modalTitle}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <video
                    src={modalVideo.src}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full object-contain"
                  />
                )
              ) : modalHasImage ? (
                <img
                  src={selectedProject.image}
                  alt={modalTitle}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <CustomArchitecturalPreview project={selectedProject} preview={copy.preview} />
              )}
            </div>

            <div className="mt-6 space-y-5">
              <div className="grid grid-cols-3 gap-3 border-y border-white/10 py-3 font-mono text-xs">
                <div>
                  <span className="block text-white/50">{copy.clientLabel}</span>
                  <span className="mt-0.5 block truncate text-[#f0b90b]">{cleanClient}</span>
                </div>
                <div>
                  <span className="block text-white/50">{copy.yearLabel}</span>
                  <span className="mt-0.5 block text-[#fafafa]">{cleanYear}</span>
                </div>
                <div>
                  <span className="block text-white/50">{copy.urlLabel}</span>
                  {isConfiguredUrl(cleanUrl) ? (
                    <button
                      type="button"
                      onClick={() => handleOpenProjectUrl(cleanUrl)}
                      className="mt-0.5 block max-w-full truncate text-left text-[#FFA500] underline underline-offset-2 hover:text-[#f0b90b]"
                    >
                      {cleanUrl}
                    </button>
                  ) : (
                    <span className="mt-0.5 block text-white/50">—</span>
                  )}
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-white/80">
                {selectedProject.fullDescription}
              </p>

              <div>
                <h4 className="font-mono text-xs uppercase tracking-wider text-[#f0b90b]">
                  {copy.deliverablesHeading}
                </h4>
                <ul className="mt-3 space-y-2">
                  {selectedProject.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-white/85">
                      <Check className="mt-0.5 size-4 shrink-0 text-[#00FF00]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + filteredProjects.length) % filteredProjects.length
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1e2026] px-4 py-2 text-xs font-semibold text-[#fafafa] hover:border-[#f0b90b]"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span>{copy.prev}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((selectedIndex + 1) % filteredProjects.length)
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1e2026] px-4 py-2 text-xs font-semibold text-[#fafafa] hover:border-[#f0b90b]"
                  >
                    <span>{copy.next}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  className="rounded-full bg-[#f0b90b] px-5 py-2 text-xs font-bold text-[#0d1117] transition-colors hover:bg-[#FFA500]"
                >
                  {copy.close}
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })()}
    </section>
  );
}
