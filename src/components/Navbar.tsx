import { useState, useEffect } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { NAV_LINKS } from '../config/portfolioConfig';
import { usePortfolio } from '../context/PortfolioContext';
import { UI_COPY } from '../i18n/translations';
import {
  useActiveSection,
  useBodyScrollLock,
  useScrollProgress,
} from '../hooks/usePortfolioHooks';

const SECTION_IDS = ['top', 'work', 'showreel', 'services', 'experience', 'challenge', 'booking', 'contact'];

function getInitials(name: string): string {
  const cleaned = name.replace(/[\[\]]/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function AnimatedBrandAvatar({
  src,
  alt,
  initials,
}: {
  src: string;
  alt: string;
  initials: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  return (
    <span className="relative inline-flex size-10 shrink-0 items-center justify-center sm:size-11 md:size-14">
      <span
        aria-hidden="true"
        className="navbar-avatar-glow pointer-events-none absolute -inset-1.5 rounded-full"
      />
      <span
        aria-hidden="true"
        className="navbar-avatar-ring absolute inset-0 rounded-full"
      />
      <span className="relative flex size-[calc(100%-6px)] items-center justify-center overflow-hidden rounded-full border-2 border-[#fafafa] bg-[#0d1117]">
        {!imgError && src ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover/brand:scale-105"
          />
        ) : (
          <span className="font-mono text-[11px] font-bold text-[#f0b90b]">{initials}</span>
        )}
      </span>
    </span>
  );
}

export function Navbar({ introDone = true }: { introDone?: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const { profile, fullName, language, projects, services, expertise } = usePortfolio();
  const navCopy = UI_COPY[language].nav;
  const labelByHref: Record<string, string> = {
    '#work': navCopy.projects,
    '#showreel': navCopy.showreel,
    '#services': navCopy.services,
    '#experience': navCopy.expertise,
    '#challenge': navCopy.challenge,
  };
  const visibleByHref: Record<string, boolean> = {
    '#work': profile.showProjects,
    '#showreel': profile.showShowreel,
    '#services': profile.showServices,
    '#experience': profile.showExpertise,
    '#challenge': profile.showChallenge,
  };
  const visibleNavLinks = NAV_LINKS.filter((link) => visibleByHref[link.href] ?? true);
  const visibleProjectsCount = projects.filter((p) => !p.hidden).length;
  const visibleServicesCount = services.filter((s) => !s.hidden).length;
  const visibleExpertiseCount = expertise.filter((d) => !d.hidden).length;
  const getBadgeCount = (href: string): number | null => {
    if (href === '#work') return visibleProjectsCount > 0 ? visibleProjectsCount : null;
    if (href === '#services') return visibleServicesCount > 0 ? visibleServicesCount : null;
    if (href === '#experience') return visibleExpertiseCount > 0 ? visibleExpertiseCount : null;
    return null;
  };
  const primaryCtaHref = profile.showBooking ? '#booking' : '#contact';

  const { progress, scrolled } = useScrollProgress();
  const activeId = useActiveSection(SECTION_IDS);

  const avatarSrc = (profile.avatarImage || profile.portraitImage || '').trim();
  const logoSrc = (profile.logoImage || '').trim();
  const initials = getInitials(fullName);

  useEffect(() => {
    setLogoError(false);
  }, [logoSrc]);

  useBodyScrollLock(mobileOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-200 ${
          scrolled
            ? 'border-b border-[#121212]/10 bg-[#fafafa]/90 shadow-[0_8px_30px_-20px_rgba(13,17,23,0.28)] backdrop-blur-md'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-2 px-3 md:h-20 md:gap-6 md:px-12">
          {/* Zone 1: Animated Circular Avatar + Brand Wordmark */}
          <a
            href="#top"
            aria-label={fullName}
            className="group/brand relative inline-flex min-w-0 flex-1 items-center gap-2 py-0.5 lg:flex-initial lg:whitespace-nowrap md:gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0b90b]"
          >
            <AnimatedBrandAvatar src={avatarSrc} alt={fullName} initials={initials} />

            <span className="relative inline-block min-w-0 py-0.5">
              <span
                key={introDone ? 'brand-ready' : 'brand-wait'}
                className="hero-letter inline-block max-w-full align-bottom"
              >
                <span className="hero-lastname-sheen inline-block max-w-full font-display text-[13px] font-bold leading-tight tracking-tight transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/brand:-translate-y-0.5 sm:text-base md:text-lg">
                  {fullName}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#f0b90b] to-[#FFA500] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/brand:scale-x-100"
              />
            </span>
          </a>

          {/* Zone 2: Visible Navigation Links */}
          <nav
            aria-label={navCopy.mainNavAria}
            className="hidden items-center gap-6 lg:flex xl:gap-8"
          >
            {visibleNavLinks.map((link) => {
              const targetId = link.href.replace('#', '');
              const isActive = activeId === targetId;
              const badgeCount = getBadgeCount(link.href);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className="group relative whitespace-nowrap shrink-0 text-sm font-medium text-[#121212] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0b90b]"
                >
                  <span
                    className={
                      isActive
                        ? 'font-bold text-[#0d1117]'
                        : 'highlight' in link && link.highlight
                          ? 'font-semibold text-[#121212]'
                          : 'text-[#121212]/75 group-hover:text-[#121212]'
                    }
                  >
                    {labelByHref[link.href] ?? link.label}
                  </span>
                  {badgeCount !== null ? (
                    <span className="ml-1 font-mono text-xs tabular-nums text-[#57606a]">
                      ({badgeCount})
                    </span>
                  ) : null}
                  <span
                    className={`absolute -bottom-1.5 left-0 h-0.5 w-full transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive
                        ? 'scale-x-100 bg-[#f0b90b]'
                        : 'origin-right scale-x-0 bg-[#121212] group-hover:origin-left group-hover:scale-x-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA + Framed Brand Logo + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0 md:gap-3">
            <a
              href={primaryCtaHref}
              className="hidden items-center gap-2 rounded-full bg-[#0d1117] px-5 py-2 text-sm font-semibold text-[#fafafa] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#1e2026] whitespace-nowrap shrink-0 lg:inline-flex focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0b90b]"
            >
              <span>{navCopy.talk}</span>
              <ArrowUpRight className="size-4 text-[#f0b90b]" aria-hidden="true" />
            </a>

            {!logoError && logoSrc && (
              <a
                href="#top"
                aria-label={`Logo ${fullName}`}
                title={fullName}
                className="brand-logo-shell group/logo relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl p-[2px] transition-transform duration-200 hover:scale-105 sm:size-11 md:size-13 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0b90b]"
              >
                <span
                  aria-hidden="true"
                  className="brand-logo-ring absolute inset-[-40%]"
                />
                <span className="brand-logo-sweep relative flex h-full w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#061124] p-0.5">
                  <img
                    src={logoSrc}
                    alt={`Logo ${fullName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-full w-full rounded-[8px] object-contain transition-transform duration-300 group-hover/logo:scale-105"
                  />
                </span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? navCopy.closeMenu : navCopy.openMenu}
              aria-expanded={mobileOpen}
              className="inline-flex size-10 items-center justify-center rounded-full bg-[#0d1117] text-[#fafafa] transition-colors hover:bg-[#1e2026] lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0b90b]"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Hairline Scroll Progress Bar */}
        <div aria-hidden="true" className="h-[2px] w-full bg-transparent">
          <div
            className="h-full origin-left bg-[#f0b90b] transition-transform duration-100"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </header>

      {/* Mobile Fullscreen Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={navCopy.mobileMenuAria}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0d1117] px-6 py-7 text-[#fafafa] lg:hidden"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AnimatedBrandAvatar src={avatarSrc} alt={fullName} initials={initials} />
              <span className="truncate font-display text-lg font-bold tracking-tight text-[#fafafa]">
                {fullName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={navCopy.closeMenu}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1e2026] text-[#fafafa]"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-4 py-6">
            {visibleNavLinks.map((link) => {
              const badgeCount = getBadgeCount(link.href);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleNavClick}
                  className="flex items-baseline justify-between border-b border-white/10 pb-3.5 font-display text-2xl font-semibold tracking-tight text-[#fafafa] transition-colors hover:text-[#f0b90b]"
                >
                  <span>{labelByHref[link.href] ?? link.label}</span>
                  {badgeCount !== null ? (
                    <span className="font-mono text-sm tabular-nums text-[#f0b90b]">
                      {badgeCount}
                    </span>
                  ) : null}
                </a>
              );
            })}
            <a
              href="#contact"
              onClick={handleNavClick}
              className="flex items-baseline justify-between border-b border-white/10 pb-3.5 font-display text-2xl font-semibold tracking-tight text-[#fafafa] transition-colors hover:text-[#f0b90b]"
            >
              <span>{navCopy.contact}</span>
            </a>
          </nav>

          <div className="flex flex-col gap-3 border-t border-white/10 pt-5">
            <a
              href={primaryCtaHref}
              onClick={handleNavClick}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f0b90b] px-6 py-3.5 text-sm font-bold text-[#0d1117]"
            >
              <span>{profile.showBooking ? navCopy.bookCall : navCopy.talk}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
              <span>{profile.email}</span>
              {profile.showContactPhone && <span>{profile.phone}</span>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
