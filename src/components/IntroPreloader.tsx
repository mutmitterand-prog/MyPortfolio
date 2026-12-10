import { useEffect, useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { UI_COPY } from '../i18n/translations';

interface IntroPreloaderProps {
  onComplete: () => void;
}

export function IntroPreloader({ onComplete }: IntroPreloaderProps) {
  const { profile, fullName, language } = usePortfolio();
  const copy = UI_COPY[language].preloader;
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    const finishNow = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setProgress(100);
      setExiting(true);
      window.setTimeout(() => {
        setDismissed(true);
        onComplete();
      }, 450);
    };

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      finishNow();
      return;
    }

    const duration = 1500;
    const startTime = Date.now();

    const intervalId = window.setInterval(() => {
      const elapsed = Math.max(0, Date.now() - startTime);
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));

      if (t >= 1) {
        window.clearInterval(intervalId);
        window.setTimeout(finishNow, 180);
      }
    }, 30);

    // Hard failsafe: guarantee preloader never blocks the page
    const failsafeId = window.setTimeout(finishNow, 2300);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(failsafeId);
    };
  }, [onComplete]);

  if (dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`${copy.ariaLabel} ${fullName}`}
      style={{ backgroundColor: '#121212', color: '#fafafa' }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting
          ? 'pointer-events-none -translate-y-full opacity-0'
          : 'translate-y-0 opacity-100'
      }`}
    >
      {/* Subtle Skip Button */}
      <button
        type="button"
        onClick={() => {
          finishedRef.current = true;
          setProgress(100);
          setExiting(true);
          window.setTimeout(() => {
            setDismissed(true);
            onComplete();
          }, 250);
        }}
        className="absolute right-5 top-5 rounded-full border border-white/15 bg-[#1e2026] px-3.5 py-1.5 font-mono text-[11px] text-white/80 transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b] md:right-8 md:top-8"
      >
        {copy.skip}
      </button>

      {/* Center Brand Logo + Bonjour + Identity */}
      <div className="flex flex-col items-center px-6 text-center">
        {!logoError && profile.logoImage ? (
          <div className="brand-logo-shell relative flex size-22 items-center justify-center overflow-hidden rounded-2xl p-[2.5px] md:size-24">
            <span aria-hidden="true" className="brand-logo-ring absolute inset-[-40%]" />
            <div className="brand-logo-sweep relative flex h-full w-full items-center justify-center overflow-hidden rounded-[14px] bg-[#061124] p-1.5">
              <img
                src={profile.logoImage}
                alt={`Logo ${fullName}`}
                onError={() => setLogoError(true)}
                className="h-full w-full rounded-xl object-contain"
              />
            </div>
          </div>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
            className="size-12 text-[#f0b90b] animate-slow-spin md:size-14"
          >
            <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
          </svg>
        )}

        <h2 className="mt-6 font-display text-3xl font-bold tracking-tight text-[#fafafa] md:text-4xl">
          {copy.greeting}
        </h2>

        <p
          className={`mt-2.5 text-sm font-medium text-white/75 transition-opacity duration-300 md:text-base ${
            progress >= 20 ? 'opacity-100' : 'opacity-60'
          }`}
        >
          {fullName} ·{' '}
          {language === 'en' && profile.roleTitle === 'Ingénieur & Entrepreneur Digital'
            ? UI_COPY.en.hero.roleDefault
            : profile.roleTitle}
        </p>
      </div>

      {/* Bottom-Right Oversized Progress Counter (0 -> 100) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 right-5 select-none font-display text-6xl font-bold leading-none tabular-nums text-white/20 md:bottom-10 md:right-10 md:text-8xl"
      >
        {progress}
      </div>

      {/* Bottom Full-Width Evolving Progress Bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15"
      >
        <div
          className="h-full bg-gradient-to-r from-[#f0b90b] to-[#FFA500] transition-[width] duration-75 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
