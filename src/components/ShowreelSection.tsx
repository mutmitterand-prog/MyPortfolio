import { useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, X, Film } from 'lucide-react';
import { type ShowreelItem } from '../config/portfolioConfig';
import { usePortfolio } from '../context/PortfolioContext';
import { useBodyScrollLock } from '../hooks/usePortfolioHooks';
import { Reveal } from './Reveal';
import { UI_COPY } from '../i18n/translations';
import { cleanBracketValue, formatProjectTitle, resolveVideoSource } from '../utils/mediaPlayer';

export function ShowreelSection() {
  const { showreels, language } = usePortfolio();
  const copy = UI_COPY[language].showreel;
  const [activeReel, setActiveReel] = useState<ShowreelItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [sceneIndex, setSceneIndex] = useState(0);

  useBodyScrollLock(Boolean(activeReel));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveReel(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!activeReel || !isPlaying || resolveVideoSource(activeReel.videoPlaceholder).kind !== 'none') {
      return;
    }
    const interval = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % activeReel.scenes.length);
    }, 2400);
    return () => window.clearInterval(interval);
  }, [activeReel, isPlaying]);

  const openReel = (item: ShowreelItem) => {
    setActiveReel(item);
    setSceneIndex(0);
    setIsPlaying(true);
  };

  const visibleShowreels = showreels.filter((item) => !item.hidden);
  const activeVideo = activeReel ? resolveVideoSource(activeReel.videoPlaceholder) : { kind: 'none' as const, src: '' };

  return (
    <section id="showreel" className="relative px-3 pt-10 md:px-6 md:pt-16">
      <div className="mx-auto max-w-[1280px] rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/90 px-5 py-14 shadow-[0_24px_60px_-38px_rgba(13,17,23,0.22)] backdrop-blur-md md:px-16 md:py-20">
        <div className="text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#57606a]">
            {copy.kicker}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#121212] md:text-5xl">
            {copy.heading}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-[#57606a] md:text-base">
            {copy.subtitle}
          </p>
        </div>

        {visibleShowreels.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-[#121212]/20 bg-[#fafafa] p-10 text-center text-sm text-[#57606a]">
            {language === 'en'
              ? 'No showreel videos published yet.'
              : 'Aucune démo vidéo publiée pour le moment.'}
          </div>
        ) : (
        <div className="mt-12 grid gap-6 md:grid-cols-3 md:gap-8">
          {visibleShowreels.map((item, idx) => {
            const videoSource = resolveVideoSource(item.videoPlaceholder);
            const displayTitle = formatProjectTitle(item.title);
            const cleanCaption = cleanBracketValue(item.videoPlaceholder, copy.interactivePreview);

            return (
              <Reveal key={item.id} delayMs={idx * 60}>
                <button
                  type="button"
                  onClick={() => openReel(item)}
                  aria-label={`Lire l’aperçu ${displayTitle}`}
                  className="group flex h-full w-full flex-col rounded-2xl border border-[#121212]/10 bg-[#fafafa]/95 p-3 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[#f0b90b]/55 hover:bg-[#ffffff] hover:shadow-[0_24px_50px_-30px_rgba(13,17,23,0.32)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0b90b]"
                >
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#0d1117]">
                    {item.posterImage ? (
                      <img
                        src={item.posterImage}
                        alt={displayTitle}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : videoSource.kind === 'html5' ? (
                      <video
                        src={videoSource.src}
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="absolute inset-0 opacity-30"
                        style={{
                          background: `radial-gradient(circle at 75% 25%, ${item.accentHex}, transparent 62%)`,
                        }}
                      />
                    )}
                    <div className="relative flex h-full w-full flex-col justify-between bg-[#0d1117]/40 p-4 text-[#fafafa]">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="truncate text-white/90">{item.tag}</span>
                        <span className="shrink-0 tabular-nums text-[#f0b90b]">{item.duration}</span>
                      </div>
                      <div className="grid place-items-center">
                        <span className="grid size-14 place-items-center rounded-full bg-[#fafafa] text-[#0d1117] shadow-lg transition-transform duration-200 group-hover:scale-110">
                          <Play className="ml-0.5 size-5 fill-current" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="truncate font-mono text-[11px] text-white/80">
                        {videoSource.kind !== 'none' ? displayTitle : cleanCaption}
                      </p>
                    </div>
                  </div>

                  <div className="px-2 pb-2 pt-4">
                    <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-[#121212]">
                      {displayTitle}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-[#57606a]">{item.description}</p>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
        )}
      </div>

      {/* Showreel Player Modal (Uploaded Video, YouTube/Vimeo Embed OR Interactive Storyboard) */}
      {activeReel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={formatProjectTitle(activeReel.title)}
          onClick={() => setActiveReel(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1117]/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#161b22] p-6 text-[#fafafa] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#f0b90b]">
                  {activeReel.tag} · {activeReel.duration}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold">
                  {formatProjectTitle(activeReel.title)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveReel(null)}
                aria-label={copy.closePlayer}
                className="inline-flex size-10 items-center justify-center rounded-full bg-[#1e2026] text-[#fafafa] hover:bg-[#f0b90b] hover:text-[#0d1117]"
              >
                <X className="size-5" />
              </button>
            </div>

            {activeVideo.kind === 'iframe' ? (
              <div className="mt-5 aspect-video overflow-hidden rounded-xl border border-white/10 bg-[#0d1117]">
                <iframe
                  src={activeVideo.src}
                  title={formatProjectTitle(activeReel.title)}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            ) : activeVideo.kind === 'html5' ? (
              <div className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#0d1117]">
                <video
                  src={activeVideo.src}
                  controls
                  autoPlay
                  playsInline
                  poster={activeReel.posterImage || undefined}
                  className="aspect-video w-full"
                />
              </div>
            ) : (
              <div className="relative mt-5 flex aspect-video flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#0d1117] p-6">
                <div
                  className="pointer-events-none absolute inset-0 opacity-25 transition-opacity duration-500"
                  style={{
                    background: `radial-gradient(circle at ${(sceneIndex + 1) * 28}% 45%, ${activeReel.accentHex}, transparent 65%)`,
                  }}
                />
                <div className="relative flex items-center justify-between font-mono text-xs text-white/70">
                  <span className="flex items-center gap-2">
                    <Film className="size-4 text-[#f0b90b]" aria-hidden="true" />
                    <span>{formatProjectTitle(activeReel.title)}</span>
                  </span>
                  <span>{isPlaying ? copy.playing : copy.paused}</span>
                </div>

                <div className="relative my-auto text-center">
                  <p className="font-mono text-xs uppercase tracking-widest text-[#f0b90b]">
                    {copy.seqPrefix} {sceneIndex + 1} {copy.seqOf} {activeReel.scenes.length}
                  </p>
                  <p className="mt-2 font-display text-xl font-semibold text-[#fafafa] md:text-2xl">
                    {activeReel.scenes[sceneIndex]}
                  </p>
                </div>

                <div className="relative flex items-center justify-between gap-4 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#f0b90b] px-4 py-1.5 text-xs font-bold text-[#0d1117]"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="size-3.5" aria-hidden="true" />
                          <span>{copy.pause}</span>
                        </>
                      ) : (
                        <>
                          <Play className="size-3.5" aria-hidden="true" />
                          <span>{copy.play}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? copy.unmuteAudio : copy.muteAudio}
                      className="inline-flex size-8 items-center justify-center rounded-full bg-[#1e2026] text-white/80 hover:text-[#fafafa]"
                    >
                      {isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {activeReel.scenes.map((scene, idx) => (
                      <button
                        key={scene}
                        type="button"
                        onClick={() => setSceneIndex(idx)}
                        aria-label={`Aller à la séquence ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === sceneIndex ? 'w-6 bg-[#f0b90b]' : 'w-2 bg-white/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            <p className="mt-4 text-sm text-white/75">{activeReel.description}</p>
          </div>
        </div>
      )}
    </section>
  );
}
