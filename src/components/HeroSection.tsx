import { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, FileDown, Github, Linkedin, MessageCircle, QrCode, Sparkles } from 'lucide-react';
import { PROFILE_CONFIG, TECH_STACK_MARQUEE } from '../config/portfolioConfig';
import { type HeroPortraitMode, usePortfolio } from '../context/PortfolioContext';
import { UI_COPY } from '../i18n/translations';

export function HeroSection({ introDone = true }: { introDone?: boolean }) {
  const {
    profile,
    fullName,
    language,
    setLanguage,
    expertise,
    isConfiguredUrl,
    notify,
    setQrModalOpen,
  } = usePortfolio();
  const hCopy = UI_COPY[language].hero;
  const qCopy = UI_COPY[language].qr;

  const displayRoleTitle =
    language === 'en' && profile.roleTitle === PROFILE_CONFIG.roleTitle
      ? hCopy.roleDefault
      : profile.roleTitle;
  const displayAcademic =
    language === 'en' &&
    (profile.academicSubtitle === PROFILE_CONFIG.academicSubtitle ||
      profile.academicSubtitle === 'Ingénieur en Computer Engineering')
      ? hCopy.academicDefault
      : profile.academicSubtitle === 'Ingénieur en Computer Engineering'
        ? PROFILE_CONFIG.academicSubtitle
        : profile.academicSubtitle;
  const displayAvailability =
    language === 'en' && profile.availabilityLabel === PROFILE_CONFIG.availabilityLabel
      ? hCopy.availabilityDefault
      : profile.availabilityLabel;
  const displayBio =
    language === 'en' && profile.bio === PROFILE_CONFIG.bio ? hCopy.bioDefault : profile.bio;

  const [imgError, setImgError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [animCycle, setAnimCycle] = useState(0);
  const [titleCharsCount, setTitleCharsCount] = useState(0);
  const [bioCharsCount, setBioCharsCount] = useState(0);
  const [typingPhase, setTypingPhase] = useState<'idle' | 'title' | 'bio' | 'done'>('idle');
  const nameHeaderRef = useRef<HTMLDivElement | null>(null);
  const wasOutsideViewport = useRef(false);
  const roleTitleRef = useRef(displayRoleTitle);
  const bioRef = useRef(displayBio);
  roleTitleRef.current = displayRoleTitle;
  bioRef.current = displayBio;

  useEffect(() => {
    if (introDone) {
      setAnimCycle((c) => c + 1);
    }
  }, [introDone]);

  useEffect(() => {
    setImgError(false);
  }, [profile.portraitImage]);

  useEffect(() => {
    setLogoError(false);
  }, [profile.logoImage]);

  useEffect(() => {
    if (!introDone || animCycle === 0) return;

    const titleChars = Array.from(roleTitleRef.current);
    const bioChars = Array.from(bioRef.current);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTitleCharsCount(titleChars.length);
      setBioCharsCount(bioChars.length);
      setTypingPhase('done');
      return;
    }

    let cancelled = false;
    let timerId = 0;
    let tIndex = 0;
    let bIndex = 0;

    setTitleCharsCount(0);
    setBioCharsCount(0);
    setTypingPhase('title');

    const stepBio = () => {
      if (cancelled) return;
      bIndex += 1;
      setBioCharsCount(bIndex);
      if (bIndex < bioChars.length) {
        timerId = window.setTimeout(stepBio, 15);
      } else {
        setTypingPhase('done');
      }
    };

    const stepTitle = () => {
      if (cancelled) return;
      tIndex += 1;
      setTitleCharsCount(tIndex);
      if (tIndex < titleChars.length) {
        timerId = window.setTimeout(stepTitle, 32);
      } else {
        setTypingPhase('bio');
        timerId = window.setTimeout(stepBio, 150);
      }
    };

    timerId = window.setTimeout(stepTitle, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [introDone, animCycle]);

  useEffect(() => {
    if (typingPhase === 'done') {
      setTitleCharsCount(Array.from(displayRoleTitle).length);
      setBioCharsCount(Array.from(displayBio).length);
    }
  }, [displayRoleTitle, displayBio, typingPhase]);

  useEffect(() => {
    const el = nameHeaderRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (!entry.isIntersecting) {
          wasOutsideViewport.current = true;
        } else if (wasOutsideViewport.current) {
          wasOutsideViewport.current = false;
          setAnimCycle((c) => c + 1);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const handleSocialClick = (label: string, url: string) => {
    if (isConfiguredUrl(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    notify(
      language === 'en'
        ? `${label} link coming soon.`
        : `Lien ${label} bientôt disponible.`
    );
  };

  const handleCvClick = () => {
    if (isConfiguredUrl(profile.cvUrl)) {
      const a = document.createElement('a');
      a.href = profile.cvUrl;
      a.target = '_blank';
      a.rel = 'noopener,noreferrer';
      if (profile.cvUrl.startsWith('data:')) {
        a.download = `CV-${fullName.replace(/\s+/g, '-')}.pdf`;
      }
      a.click();
      return;
    }
    notify(
      language === 'en'
        ? 'Resume PDF will be available shortly.'
        : 'CV PDF bientôt disponible.'
    );
  };

  const visibleDomainsCount = expertise.filter((d) => !d.hidden).length;

  const kpis = [
    { value: profile.yearsExp, label: hCopy.kpiExp },
    { value: profile.deliveredCount, label: hCopy.kpiDelivered },
    { value: String(visibleDomainsCount), label: hCopy.kpiDomains },
    { value: profile.responseTime, label: hCopy.kpiResponse },
  ];

  const mode: HeroPortraitMode = profile.heroPortraitMode ?? 'editorial-right';
  const isFramedMode = mode === 'framed';
  const isDarkSurface = mode === 'cinematic-dark';
  const isRightSplitLayout =
    mode === 'editorial-right' || mode === 'cinematic-dark' || mode === 'split-glass';
  const showBackdropLayer = !isFramedMode && !imgError && Boolean(profile.portraitImage);

  return (
    <section id="top" className="relative px-3 pt-20 md:px-6 md:pt-24">
      <div
        className={`relative mx-auto flex min-h-[calc(100svh-100px)] max-w-[1440px] flex-col overflow-hidden rounded-[20px] border backdrop-blur-md transition-colors duration-500 ${
          isDarkSurface
            ? 'hero-cinematic-surface border-white/12 text-[#fafafa] shadow-[0_28px_80px_-36px_rgba(0,0,0,0.75)]'
            : 'hero-studio-surface border-[#121212]/12 text-[#121212] shadow-[0_24px_70px_-40px_rgba(13,17,23,0.25)]'
        }`}
      >
        {/* Background Portrait Modes (4 face-safe & visibility-calibrated variations) */}
        {showBackdropLayer && mode === 'editorial-right' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_76%_36%,rgba(240,185,11,0.2),transparent_52%)]" />
            <div className="absolute inset-x-0 top-24 bottom-0 sm:top-20 lg:left-[46%] lg:right-0 lg:top-2">
              <img
                src={profile.portraitImage}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="hero-editorial-right-mask h-full w-full object-cover object-[50%_14%] opacity-40 contrast-105 transition-opacity duration-700 md:opacity-78 lg:opacity-92"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#fafaf8]/95 via-[#fafaf8]/78 to-[#fafaf8]/95 lg:bg-gradient-to-r lg:from-[#fafaf8]/98 lg:via-[#fafaf8]/88 lg:via-[50%] lg:to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#fafaf8]/85 via-[#fafaf8]/35 to-transparent lg:h-24" />
          </div>
        )}

        {showBackdropLayer && mode === 'backdrop' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_54%_48%,rgba(240,185,11,0.22),transparent_56%)]" />
            <div className="absolute inset-x-0 top-28 bottom-0 sm:top-28 lg:left-[28%] lg:right-[6%] lg:top-28">
              <img
                src={profile.portraitImage}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="hero-backdrop-portrait-mask h-full w-full object-cover object-[50%_12%] opacity-42 contrast-105 transition-opacity duration-700 md:opacity-62"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-[#fafaf8]/96 via-[#fafaf8]/72 to-[#fafaf8]/80 lg:from-[#fafaf8]/96 lg:via-[#fafaf8]/68 lg:to-[#fafaf8]/74" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#fafaf8]/85 via-transparent to-[#fafaf8]/60" />
          </div>
        )}

        {showBackdropLayer && mode === 'cinematic-dark' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_34%,rgba(240,185,11,0.24),transparent_50%)]" />
            <div className="absolute inset-x-0 top-24 bottom-0 sm:top-20 lg:left-[46%] lg:right-0 lg:top-2">
              <img
                src={profile.portraitImage}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="hero-editorial-right-mask h-full w-full object-cover object-[50%_14%] opacity-48 contrast-108 transition-opacity duration-700 md:opacity-80 lg:opacity-90"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#0d1117]/94 via-[#0d1117]/74 to-[#0d1117]/94 lg:bg-gradient-to-r lg:from-[#0d1117]/98 lg:via-[#0d1117]/86 lg:via-[50%] lg:to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0d1117]/88 via-[#0d1117]/35 to-transparent lg:h-24" />
          </div>
        )}

        {showBackdropLayer && mode === 'split-glass' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute inset-x-0 top-24 bottom-0 sm:top-20 lg:inset-y-0 lg:left-auto lg:right-0 lg:top-0 lg:w-[46%]">
              <img
                src={profile.portraitImage}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover object-[50%_14%] opacity-42 contrast-105 transition-opacity duration-700 lg:opacity-95"
              />
              <div className="hidden lg:block lg:absolute lg:inset-y-0 lg:left-0 lg:w-40 lg:bg-gradient-to-r lg:from-[#fafaf8] lg:via-[#fafaf8]/70 lg:to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#fafaf8]/92 via-[#fafaf8]/76 to-[#fafaf8]/92 lg:bg-gradient-to-t lg:from-[#fafaf8]/45 lg:via-transparent lg:to-[#fafaf8]/15" />
            </div>
          </div>
        )}

        <div className="relative z-10 flex flex-1 flex-col justify-between px-5 pb-7 pt-6 md:px-12 md:pb-10 md:pt-8">
          {/* Top Utility Row: Availability + FR | EN Switcher */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p
              className={`font-mono text-xs uppercase tracking-[0.2em] ${
                isDarkSurface ? 'text-white/75' : 'text-[#57606a]'
              }`}
            >
              {displayAvailability} · {profile.nickname}
            </p>
            <div
              role="group"
              aria-label="Choisir la langue"
              className={`inline-flex items-center rounded-full border p-0.5 font-mono text-[11px] font-bold shadow-xs ${
                isDarkSurface
                  ? 'border-white/20 bg-white/10 backdrop-blur-md'
                  : 'border-[#121212]/15 bg-[#ffffff]'
              }`}
            >
              {(['fr', 'en'] as const).map((langOption) => {
                const active = language === langOption;
                return (
                  <button
                    key={langOption}
                    type="button"
                    onClick={() => {
                      setLanguage(langOption);
                      setAnimCycle((c) => c + 1);
                    }}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1 uppercase transition-colors ${
                      active
                        ? isDarkSurface
                          ? 'bg-[#f0b90b] text-[#0d1117]'
                          : 'bg-[#0d1117] text-[#f0b90b]'
                        : isDarkSurface
                          ? 'text-white/75 hover:text-[#fafafa]'
                          : 'text-[#57606a] hover:text-[#121212]'
                    }`}
                  >
                    {langOption}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Oversized Typographic Display Header with Face-Safe Alignment */}
          <div
            ref={nameHeaderRef}
            className={`group/name min-w-0 ${isRightSplitLayout ? 'text-center lg:text-left' : 'text-center'}`}
          >
            <h1
              key={animCycle}
              aria-label={fullName}
              className={`select-none font-display font-bold uppercase leading-[1.08] tracking-tight ${
                isRightSplitLayout
                  ? mode === 'split-glass'
                    ? 'mx-auto max-w-full text-[clamp(1.75rem,4.6vw,4.5rem)] lg:mx-0 lg:max-w-[52%]'
                    : 'mx-auto max-w-full text-[clamp(1.75rem,4.8vw,4.7rem)] lg:mx-0 lg:max-w-[55%]'
                  : 'mx-auto max-w-5xl text-[clamp(1.9rem,6.4vw,6.1rem)]'
              }`}
            >
              <span
                className={`inline-flex max-w-full flex-wrap items-baseline gap-x-[0.28em] ${
                  isRightSplitLayout ? 'justify-center lg:justify-start' : 'justify-center'
                }`}
              >
                <span
                  className={`inline-flex flex-wrap ${
                    isRightSplitLayout ? 'justify-center lg:justify-start' : 'justify-center'
                  }`}
                >
                  {Array.from(profile.firstName).map((char, idx) => (
                    <span
                      key={`fn-${idx}`}
                      className="inline-block overflow-y-hidden px-[0.04em] -mx-[0.04em] py-2 align-bottom"
                    >
                      <span
                        style={{ animationDelay: `${idx * 42}ms` }}
                        className="hero-letter inline-block"
                      >
                        <span
                          style={{ animationDelay: `${idx * 95}ms` }}
                          className={`hero-ambient-wave inline-block transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 ${
                            isDarkSurface ? 'text-outline-light' : 'text-outline'
                          }`}
                        >
                          {char === ' ' ? '\u00A0' : char}
                        </span>
                      </span>
                    </span>
                  ))}
                </span>
                <span
                  className={`inline-flex flex-wrap ${
                    isRightSplitLayout ? 'justify-center lg:justify-start' : 'justify-center'
                  }`}
                >
                  {Array.from(profile.lastName).map((char, idx) => (
                    <span
                      key={`ln-${idx}`}
                      className="inline-block overflow-y-hidden px-[0.04em] -mx-[0.04em] py-2 align-bottom"
                    >
                      <span
                        style={{
                          animationDelay: `${(profile.firstName.length + idx) * 42}ms`,
                        }}
                        className="hero-letter inline-block"
                      >
                        <span
                          style={{
                            animationDelay: `${(profile.firstName.length + idx) * 95}ms`,
                          }}
                          className={`hero-ambient-wave inline-block transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 ${
                            isDarkSurface ? 'hero-lastname-sheen-light' : 'hero-lastname-sheen'
                          }`}
                        >
                          {char === ' ' ? '\u00A0' : char}
                        </span>
                      </span>
                    </span>
                  ))}
                </span>
              </span>
            </h1>
            <div
              aria-hidden="true"
              className={`relative mt-3 h-[3px] w-36 overflow-hidden rounded-full transition-all duration-300 group-hover/name:w-52 ${
                isRightSplitLayout ? 'mx-auto lg:mx-0' : 'mx-auto'
              } ${isDarkSurface ? 'bg-white/15' : 'bg-[#121212]/12'}`}
            >
              <span className="hero-bar-glide absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#f0b90b] to-[#FFA500]" />
            </div>
          </div>

          {/* Responsive Split Composition */}
          <div
            className={`relative mt-7 grid flex-1 items-center gap-7 lg:mt-10 ${
              !isFramedMode
                ? 'lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-end lg:gap-10'
                : profile.showChallenge || profile.showSocialLinks
                  ? 'lg:grid-cols-[minmax(0,1fr)_minmax(280px,400px)_minmax(0,1fr)]'
                  : 'lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,400px)] lg:gap-12'
            }`}
          >
            {/* Left Column (Order 1 on both mobile and desktop) */}
            <div className="order-1 flex w-full min-w-0 flex-col items-start">
              <p
                className={`font-mono text-xs uppercase tracking-[0.18em] ${
                  isDarkSurface ? 'text-white/70' : 'text-[#57606a]'
                }`}
              >
                {displayAcademic}
              </p>
              <h2
                aria-label={displayRoleTitle}
                className={`mt-2 grid w-full max-w-xl font-display text-[1.45rem] font-bold leading-[1.22] tracking-tight sm:text-3xl lg:text-[2.25rem] ${
                  isDarkSurface ? 'text-[#fafafa]' : 'text-[#121212]'
                }`}
              >
                <span className="invisible col-start-1 row-start-1 select-none break-words" aria-hidden="true">
                  {displayRoleTitle}
                </span>
                <span aria-hidden="true" className="col-start-1 row-start-1 break-words">
                  {Array.from(displayRoleTitle).slice(0, titleCharsCount).join('')}
                  {typingPhase === 'title' && (
                    <span className="typewriter-caret ml-0.5 inline-block h-[0.85em] w-[3px] translate-y-[0.08em] rounded-full bg-[#f0b90b]" />
                  )}
                </span>
              </h2>
              <p
                aria-label={displayBio}
                className={`mt-4 grid w-full max-w-xl text-[15px] leading-relaxed md:text-base ${
                  isDarkSurface ? 'text-white/85' : 'text-[#121212]/85'
                }`}
              >
                <span className="invisible col-start-1 row-start-1 select-none break-words" aria-hidden="true">
                  {displayBio}
                </span>
                <span aria-hidden="true" className="col-start-1 row-start-1 break-words">
                  {Array.from(displayBio).slice(0, bioCharsCount).join('')}
                  {(typingPhase === 'bio' || typingPhase === 'done') && (
                    <span
                      className={`typewriter-caret ml-0.5 inline-block h-[0.95em] w-[2px] translate-y-[0.12em] rounded-full bg-[#f0b90b] transition-opacity duration-500 ${
                        typingPhase === 'done' ? 'opacity-60' : 'opacity-100'
                      }`}
                    />
                  )}
                </span>
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#contact"
                  className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 ${
                    isDarkSurface
                      ? 'bg-[#f0b90b] text-[#0d1117] hover:bg-[#ffca28]'
                      : 'bg-[#0d1117] text-[#fafafa] hover:bg-[#1e2026]'
                  }`}
                >
                  <span>{hCopy.collaborate}</span>
                  <ArrowUpRight
                    className={`size-4 ${isDarkSurface ? 'text-[#0d1117]' : 'text-[#f0b90b]'}`}
                    aria-hidden="true"
                  />
                </a>
                {profile.showProjects && (
                  <a
                    href="#work"
                    className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold backdrop-blur-xs transition-colors duration-200 whitespace-nowrap shrink-0 ${
                      isDarkSurface
                        ? 'border-white/20 bg-white/10 text-[#fafafa] hover:border-white/40 hover:bg-white/20'
                        : 'border-[#121212]/20 bg-[#f0f0f0]/90 text-[#121212] hover:border-[#121212] hover:bg-[#121212] hover:text-[#fafafa]'
                    }`}
                  >
                    <span>{hCopy.viewProjects}</span>
                  </a>
                )}
                {profile.showCvButton && (
                  <button
                    type="button"
                    onClick={handleCvClick}
                    className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold backdrop-blur-xs transition-colors duration-200 whitespace-nowrap shrink-0 ${
                      isDarkSurface
                        ? 'border-white/20 bg-white/10 text-[#fafafa] hover:border-[#f0b90b] hover:bg-[#f0b90b] hover:text-[#0d1117]'
                        : 'border-[#121212]/20 bg-[#ffffff]/90 text-[#121212] hover:border-[#f0b90b] hover:bg-[#f0b90b] hover:text-[#0d1117]'
                    }`}
                  >
                    <FileDown className="size-4" aria-hidden="true" />
                    <span>{hCopy.cvPdf}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Center Column: Optional Framed Portrait Card when heroPortraitMode === 'framed' */}
            {isFramedMode && (
              <div className="order-2 relative mx-auto w-full max-w-[330px] lg:max-w-[380px]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(240,185,11,0.26),transparent_68%)]"
                />
                <div className="group relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[#121212]/12 bg-[#161b22] shadow-[0_30px_60px_-30px_rgba(13,17,23,0.45)]">
                  {!imgError && profile.portraitImage ? (
                    <img
                      src={profile.portraitImage}
                      alt={`Portrait — ${fullName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="h-full w-full object-cover object-top grayscale contrast-110 transition-all duration-700 ease-out group-hover:scale-[1.03] group-hover:grayscale-0"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[#161b22] p-6 text-center text-[#fafafa]">
                      <span className="font-mono text-sm text-[#f0b90b]">
                        {PROFILE_CONFIG.portraitPlaceholderLabel}
                      </span>
                      <span className="mt-2 text-xs text-white/65">
                        {hCopy.portraitHint}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[#0d1117]/95 via-[#0d1117]/55 to-transparent px-4 pb-4 pt-10">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-[#f0b90b]">
                        {profile.portraitImage === PROFILE_CONFIG.portraitImage
                          ? PROFILE_CONFIG.portraitPlaceholderLabel
                          : profile.nickname}
                      </p>
                      <p className="truncate text-sm font-medium text-[#fafafa]">
                        {fullName}
                        {profile.showContactLocation ? ` · ${profile.location}` : ''}
                      </p>
                    </div>
                    {!logoError && profile.logoImage && (
                      <div className="brand-logo-shell relative size-13 shrink-0 overflow-hidden rounded-xl p-[2px] md:size-14">
                        <span aria-hidden="true" className="brand-logo-ring absolute inset-[-40%]" />
                        <div className="brand-logo-sweep relative h-full w-full overflow-hidden rounded-[10px] bg-[#061124] p-0.5">
                          <img
                            src={profile.logoImage}
                            alt={`Logo ${fullName}`}
                            referrerPolicy="no-referrer"
                            onError={() => setLogoError(true)}
                            className="h-full w-full rounded-[8px] object-contain"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Right Column: Clean Ordered Dock for Social Links, Challenge Seal & Brand Identity */}
            {(!isFramedMode || profile.showChallenge || profile.showSocialLinks) && (
              <div
                className={`order-3 flex w-full flex-col gap-3.5 ${
                  isFramedMode
                    ? 'lg:w-auto lg:items-end lg:justify-end lg:gap-4'
                    : 'lg:w-auto lg:items-end lg:justify-end lg:self-end lg:gap-3.5'
                }`}
              >
                {profile.showSocialLinks && (
                  <div
                    className={`flex flex-wrap items-center gap-2 ${
                      isFramedMode
                        ? 'justify-start lg:flex-col lg:items-end'
                        : 'justify-start lg:justify-end'
                    }`}
                  >
                    {[
                      { label: 'GitHub', url: profile.githubUrl, Icon: Github },
                      { label: 'LinkedIn', url: profile.linkedinUrl, Icon: Linkedin },
                      { label: 'WhatsApp', url: profile.whatsappUrl, Icon: MessageCircle },
                    ].map(({ label, url, Icon }) => {
                      const configured = isConfiguredUrl(url);
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => handleSocialClick(label, url)}
                          title={
                            configured
                              ? url
                              : language === 'en'
                                ? `${label}: click to configure`
                                : `${label} : cliquez pour configurer`
                          }
                          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold backdrop-blur-md transition-colors whitespace-nowrap shrink-0 ${
                            isDarkSurface
                              ? 'border-white/20 bg-[#0d1117]/80 text-[#fafafa] hover:border-[#f0b90b] hover:bg-[#f0b90b] hover:text-[#0d1117]'
                              : 'border-[#121212]/15 bg-[#ffffff]/92 text-[#121212] hover:border-[#0d1117] hover:bg-[#0d1117] hover:text-[#fafafa]'
                          }`}
                        >
                          <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {(!isFramedMode || profile.showChallenge) && (
                  <div
                    className={`flex w-full items-center justify-between gap-3 ${
                      !isFramedMode ? 'lg:w-auto lg:justify-end' : 'lg:w-auto lg:justify-end'
                    }`}
                  >
                    {!isFramedMode && (
                      <div className="inline-flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-white/15 bg-[#0d1117]/92 px-3.5 py-2.5 text-[#fafafa] shadow-lg backdrop-blur-md sm:flex-initial">
                        {!logoError && profile.logoImage && (
                          <div className="brand-logo-shell relative size-11 shrink-0 overflow-hidden rounded-xl p-[2px]">
                            <span aria-hidden="true" className="brand-logo-ring absolute inset-[-40%]" />
                            <div className="brand-logo-sweep relative h-full w-full overflow-hidden rounded-[10px] bg-[#061124] p-0.5">
                              <img
                                src={profile.logoImage}
                                alt={`Logo ${fullName}`}
                                referrerPolicy="no-referrer"
                                onError={() => setLogoError(true)}
                                className="h-full w-full rounded-[8px] object-contain"
                              />
                            </div>
                          </div>
                        )}
                        <div className="min-w-0 flex-1 text-left">
                          <p className="font-mono text-[10px] text-[#f0b90b] break-words">
                            {profile.nickname}
                          </p>
                          <p className="text-xs font-semibold leading-snug text-[#fafafa] break-words">
                            {fullName}
                            {profile.showContactLocation ? ` · ${profile.location}` : ''}
                          </p>
                        </div>
                        {profile.showQrCode && (
                          <button
                            type="button"
                            onClick={() => setQrModalOpen(true)}
                            aria-label={qCopy.btnLabel}
                            title={qCopy.title}
                            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-[#f0b90b] transition-colors hover:border-[#f0b90b] hover:bg-[#f0b90b] hover:text-[#0d1117]"
                          >
                            <QrCode className="size-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                    {isFramedMode && profile.showQrCode && (
                      <button
                        type="button"
                        onClick={() => setQrModalOpen(true)}
                        aria-label={qCopy.btnLabel}
                        title={qCopy.title}
                        className="inline-flex items-center gap-2 rounded-full border border-[#121212]/15 bg-[#ffffff]/92 px-3.5 py-2 text-xs font-semibold text-[#121212] backdrop-blur-md transition-colors hover:border-[#0d1117] hover:bg-[#0d1117] hover:text-[#f0b90b]"
                      >
                        <QrCode className="size-4" aria-hidden="true" />
                        <span>{qCopy.btnLabel}</span>
                      </button>
                    )}

                    {profile.showChallenge && (
                      <a
                        href="#challenge"
                        aria-label={hCopy.challengeAria}
                        className={`group relative grid shrink-0 place-items-center rounded-full border backdrop-blur-md transition-transform duration-200 hover:scale-105 ${
                          isFramedMode ? 'size-24 md:size-28' : 'size-18 sm:size-20 md:size-22'
                        } ${
                          isDarkSurface
                            ? 'border-white/20 bg-[#0d1117]/80 text-[#fafafa]'
                            : 'border-[#121212]/15 bg-[#f0f0f0]/95 text-[#121212]'
                        }`}
                      >
                        <svg
                          viewBox="0 0 120 120"
                          className="animate-slow-spin size-full p-1"
                          aria-hidden="true"
                        >
                          <defs>
                            <path
                              id="challengeCircle"
                              d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
                            />
                          </defs>
                          <text
                            className={`fill-current font-mono font-semibold uppercase ${
                              language === 'fr'
                                ? 'text-[7.2px] tracking-[1.2px]'
                                : 'text-[9.5px] tracking-[2.4px]'
                            }`}
                          >
                            <textPath href="#challengeCircle">{hCopy.challengeRing}</textPath>
                          </text>
                        </svg>
                        <span
                          className={`absolute grid place-items-center rounded-full transition-transform duration-200 group-hover:rotate-12 ${
                            isFramedMode ? 'size-11 md:size-12' : 'size-8 sm:size-9 md:size-10'
                          } ${
                            isDarkSurface
                              ? 'bg-[#f0b90b] text-[#0d1117]'
                              : 'bg-[#0d1117] text-[#f0b90b]'
                          }`}
                        >
                          <Sparkles
                            className={isFramedMode ? 'size-5' : 'size-4'}
                            aria-hidden="true"
                          />
                        </span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Skill Marquee Divider */}
        <div
          className={`relative z-10 overflow-hidden border-t py-4 text-[#fafafa] ${
            isDarkSurface
              ? 'border-white/12 bg-[#06090f]'
              : 'border-[#121212]/10 bg-[#0d1117]'
          }`}
        >
          <div className="animate-marquee items-center">
            {[...TECH_STACK_MARQUEE, ...TECH_STACK_MARQUEE].map((skill, idx) => (
              <span
                key={`${skill}-${idx}`}
                className="flex items-center gap-6 px-4 font-display text-lg font-semibold uppercase tracking-tight md:text-2xl whitespace-nowrap"
              >
                <span>{skill}</span>
                <span className="text-[#f0b90b]" aria-hidden="true">
                  ✦
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Column Quantitative Impact Strip */}
      {profile.showHeroKpis && (
        <div className="mx-auto mt-6 grid max-w-[1440px] grid-cols-2 gap-4 rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/90 px-6 py-6 shadow-[0_20px_50px_-38px_rgba(13,17,23,0.22)] backdrop-blur-md md:grid-cols-4 md:px-12">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="group relative flex flex-col rounded-xl border border-transparent px-3 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#f0b90b]/40 hover:bg-[#fafafa]"
            >
              <span className="font-display text-2xl font-bold tracking-tight tabular-nums text-[#121212] transition-colors group-hover:text-[#0d1117] md:text-3xl">
                {kpi.value}
              </span>
              <span className="mt-1 text-xs font-medium text-[#57606a] md:text-sm">
                {kpi.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
