import { useState, useEffect, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Github,
  Linkedin,
  Mail,
  MessageCircle,
  Phone,
  MapPin,
  ArrowUp,
  Send,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { PROFILE_CONFIG } from '../config/portfolioConfig';
import { usePortfolio } from '../context/PortfolioContext';
import { UI_COPY } from '../i18n/translations';
import { Reveal } from './Reveal';
import { ModernBookingCalendar } from './ModernBookingCalendar';
import { PortfolioQrInlineCard } from './PortfolioQrCode';

export function BookingAndContactSection() {
  const { profile, fullName, language, isConfiguredUrl, notify } = usePortfolio();
  const bCopy = UI_COPY[language].booking;
  const cCopy = UI_COPY[language].contact;
  const hCopy = UI_COPY[language].hero;

  const [emailCopied, setEmailCopied] = useState(false);
  const [useExternalIframe, setUseExternalIframe] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [footerAvatarError, setFooterAvatarError] = useState(false);

  const footerAvatarSrc = (profile.avatarImage || profile.portraitImage || '').trim();

  useEffect(() => {
    setLogoError(false);
  }, [profile.logoImage]);

  useEffect(() => {
    setFooterAvatarError(false);
  }, [footerAvatarSrc]);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSent, setContactSent] = useState<{
    ok: boolean;
    deliveredViaEmail: boolean;
  } | null>(null);

  const hasLiveCal = /^https:\/\//i.test((profile.calLink || '').trim());

  const displayAvailability =
    language === 'en' && profile.availabilityLabel === PROFILE_CONFIG.availabilityLabel
      ? hCopy.availabilityDefault
      : profile.availabilityLabel;

  const displayRoleTitle =
    language === 'en' && profile.roleTitle === PROFILE_CONFIG.roleTitle
      ? hCopy.roleDefault
      : profile.roleTitle;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setEmailCopied(true);
      notify(profile.email);
      window.setTimeout(() => setEmailCopied(false), 2200);
    } catch {
      notify(profile.email);
    }
  };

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

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const cleanName = contactName.trim().slice(0, 80);
    const cleanEmail = contactEmail.trim().slice(0, 120);
    const cleanSubject =
      contactSubject.trim().slice(0, 120) ||
      (language === 'en' ? 'Portfolio contact' : 'Prise de contact portfolio');
    const cleanMessage = contactMessage.trim().slice(0, 2000);

    if (
      cleanName.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) ||
      cleanMessage.length < 5
    ) {
      setContactError(
        language === 'en'
          ? 'Please enter your name, a valid email, and a message (min 5 characters).'
          : 'Veuillez saisir un nom, un email valide et un message d’au moins 5 caractères.'
      );
      return;
    }

    setContactError(null);
    setContactSent(null);
    setSending(true);

    try {
      await addDoc(collection(db, 'contactMessages'), {
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
        createdAt: serverTimestamp(),
      });

      let deliveredViaEmail = false;
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            subject: cleanSubject,
            message: cleanMessage,
          }),
        });
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          const data = (await res.json()) as { deliveredViaEmail?: boolean };
          deliveredViaEmail = Boolean(data.deliveredViaEmail);
        }
      } catch {
        // Cloud message already saved in Firestore
      }

      setContactSent({
        ok: true,
        deliveredViaEmail,
      });
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
      notify(cCopy.sentSuccess);
    } catch {
      setContactError(
        language === 'en'
          ? 'Unable to send message right now — please try again.'
          : 'Impossible d’envoyer le message pour le moment — veuillez réessayer.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Booking Section */}
      {profile.showBooking && (
        <section id="booking" className="relative px-3 pb-16 md:px-6 md:pb-24">
          <Reveal>
            <div className="mx-auto max-w-[1280px] rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/92 px-5 py-14 shadow-[0_24px_60px_-35px_rgba(13,17,23,0.24)] backdrop-blur-md md:px-14 md:py-20">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#57606a]">
                    {bCopy.kicker}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#121212] md:text-5xl">
                    {bCopy.heading}
                  </h2>
                  <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#57606a] md:text-base">
                    {bCopy.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasLiveCal && (
                    <>
                      <div className="inline-flex rounded-full bg-[#f0f0f0] p-1 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setUseExternalIframe(false)}
                          className={`rounded-full px-3.5 py-1.5 transition-colors ${
                            !useExternalIframe
                              ? 'bg-[#0d1117] text-[#fafafa]'
                              : 'text-[#121212]/70 hover:text-[#121212]'
                          }`}
                        >
                          {bCopy.tabBuiltin}
                        </button>
                        <button
                          type="button"
                          onClick={() => setUseExternalIframe(true)}
                          className={`rounded-full px-3.5 py-1.5 transition-colors ${
                            useExternalIframe
                              ? 'bg-[#0d1117] text-[#fafafa]'
                              : 'text-[#121212]/70 hover:text-[#121212]'
                          }`}
                        >
                          {bCopy.tabCalCom}
                        </button>
                      </div>
                      <a
                        href={profile.calLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0d1117] px-4 py-2 text-xs font-semibold text-[#fafafa] hover:bg-[#1e2026] whitespace-nowrap shrink-0"
                      >
                        <span>{bCopy.openCal}</span>
                        <ArrowUpRight className="size-3.5 text-[#f0b90b]" aria-hidden="true" />
                      </a>
                    </>
                  )}
                </div>
              </div>

              <p className="mt-6 border-y border-[#121212]/10 py-3 font-mono text-xs text-[#121212]/80 md:text-sm">
                {bCopy.duration} · {bCopy.platform} · {bCopy.weekdaysNote}
              </p>

              {hasLiveCal && useExternalIframe ? (
                <div className="mt-8 overflow-hidden rounded-[24px] border border-[#121212]/12 bg-[#ffffff] p-3 shadow-[0_28px_70px_-35px_rgba(13,17,23,0.3)] md:p-4">
                  <div className="h-[660px] w-full overflow-hidden rounded-[18px] bg-[#121212]">
                    <iframe
                      src={profile.calLink}
                      title={bCopy.heading}
                      loading="lazy"
                      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                      referrerPolicy="no-referrer"
                      className="h-full w-full border-0"
                    />
                  </div>
                </div>
              ) : (
                <ModernBookingCalendar />
              )}
            </div>
          </Reveal>
        </section>
      )}

      {/* Contact Section with Direct Server Form */}
      <section
        id="contact"
        className={`relative px-3 pb-20 md:px-6 md:pb-10 ${!profile.showBooking ? 'pt-14 md:pt-20' : ''}`}
      >
        <div className="mx-auto max-w-[1380px] rounded-[20px] border border-white/10 bg-[#0d1117] px-5 py-16 text-[#fafafa] md:px-16 md:py-24">
          <div
            className={
              profile.showContactForm
                ? 'grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:items-start'
                : 'max-w-2xl'
            }
          >
            {/* Left Column: Editorial Headline + Quick Contacts + Socials */}
            <div>
              <div className="flex items-center gap-4">
                {!logoError && profile.logoImage && (
                  <div className="brand-logo-shell relative size-14 shrink-0 overflow-hidden rounded-2xl p-[2px]">
                    <span aria-hidden="true" className="brand-logo-ring absolute inset-[-40%]" />
                    <div className="brand-logo-sweep relative h-full w-full overflow-hidden rounded-[14px] bg-[#061124] p-1">
                      <img
                        src={profile.logoImage}
                        alt={`Logo ${fullName}`}
                        referrerPolicy="no-referrer"
                        onError={() => setLogoError(true)}
                        className="h-full w-full rounded-xl object-contain"
                      />
                    </div>
                  </div>
                )}
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#f0b90b]">
                  {displayAvailability}
                </p>
              </div>
              <h2 className="mt-5 max-w-2xl text-balance font-display text-[clamp(2.2rem,5vw,4.2rem)] font-bold uppercase leading-[0.95] tracking-tight text-[#fafafa]">
                {cCopy.heading}
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 md:text-lg">
                {cCopy.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#161b22] px-5 py-3 text-sm font-semibold text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b]"
                >
                  {emailCopied ? (
                    <>
                      <Check className="size-4 text-[#00FF00]" aria-hidden="true" />
                      <span>{cCopy.emailCopied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" aria-hidden="true" />
                      <span>{cCopy.copyEmail}</span>
                    </>
                  )}
                </button>
                {profile.showCvButton && (
                  <button
                    type="button"
                    onClick={() => {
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
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#161b22] px-5 py-3 text-sm font-semibold text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b]"
                  >
                    <FileDown className="size-4 text-[#f0b90b]" aria-hidden="true" />
                    <span>{cCopy.downloadCv}</span>
                  </button>
                )}
              </div>

              <div className="mt-10 grid gap-3 sm:grid-cols-2">
                <div
                  className={`rounded-xl border border-white/10 bg-[#161b22] p-4 ${
                    !profile.showContactPhone ? 'sm:col-span-2' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 font-mono text-xs text-[#f0b90b]">
                    <Mail className="size-3.5" aria-hidden="true" />
                    {cCopy.emailCard}
                  </span>
                  <p className="mt-1.5 truncate text-sm font-medium text-[#fafafa]">
                    {profile.email}
                  </p>
                </div>
                {profile.showContactPhone && (
                  <div className="rounded-xl border border-white/10 bg-[#161b22] p-4">
                    <span className="flex items-center gap-2 font-mono text-xs text-[#f0b90b]">
                      <Phone className="size-3.5" aria-hidden="true" />
                      {cCopy.phoneCard}
                    </span>
                    <p className="mt-1.5 truncate text-sm font-medium text-[#fafafa]">
                      {profile.phone}
                    </p>
                  </div>
                )}
                {profile.showContactLocation && (
                  <div className="rounded-xl border border-white/10 bg-[#161b22] p-4 sm:col-span-2">
                    <span className="flex items-center gap-2 font-mono text-xs text-[#f0b90b]">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      {cCopy.locationCard}
                    </span>
                    <p className="mt-1.5 truncate text-sm font-medium text-[#fafafa]">
                      {profile.location}
                    </p>
                  </div>
                )}
              </div>

              {profile.showSocialLinks && (
                <div className="mt-7 flex flex-wrap items-center gap-3">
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
                        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#1e2026] px-4 py-2 text-sm font-medium text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b]"
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Direct Message Form (No mailto required) */}
            {profile.showContactForm && (
              <form
                onSubmit={handleContactSubmit}
                className="rounded-2xl border border-white/10 bg-[#161b22] p-6 md:p-8"
              >
                <h3 className="font-display text-xl font-bold text-[#fafafa]">
                  {cCopy.formTitle}
                </h3>
                <p className="mt-1 text-xs text-white/65">{cCopy.formSub}</p>

                {contactSent && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#00FF00]/50 bg-[#0d1117] p-3.5 text-xs text-[#fafafa]">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#00FF00]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">{cCopy.sentSuccess}</p>
                      {contactSent.deliveredViaEmail && (
                        <p className="mt-0.5 text-white/70">{cCopy.sentEmailConfirm}</p>
                      )}
                    </div>
                  </div>
                )}

                {contactError && (
                  <p className="mt-4 rounded-xl border border-[#FF0000]/60 bg-[#0d1117] p-3 text-xs text-[#fafafa]">
                    {contactError}
                  </p>
                )}

                <div className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block font-mono text-[11px] text-white/70"
                      >
                        {cCopy.nameLabel}
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        minLength={2}
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder={bCopy.namePlaceholder}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0d1117] px-3.5 py-2.5 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block font-mono text-[11px] text-white/70"
                      >
                        {cCopy.emailLabel}
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder={bCopy.emailPlaceholder}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0d1117] px-3.5 py-2.5 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block font-mono text-[11px] text-white/70"
                    >
                      {cCopy.subjectLabel}
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder={cCopy.subjectPlaceholder}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0d1117] px-3.5 py-2.5 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block font-mono text-[11px] text-white/70"
                    >
                      {cCopy.messageLabel}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      minLength={5}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder={cCopy.messagePlaceholder}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0d1117] px-3.5 py-2.5 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f0b90b] px-6 py-3.5 text-sm font-bold text-[#0d1117] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#FFA500] disabled:opacity-60"
                  >
                    <Send className="size-4" aria-hidden="true" />
                    <span>{sending ? cCopy.sendingBtn : cCopy.sendBtn}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          <PortfolioQrInlineCard />
        </div>

        <footer className="mx-auto mt-6 flex max-w-[1380px] flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[#121212]/12 bg-[#ffffff]/90 px-5 py-4 text-sm font-medium text-[#57606a] shadow-[0_16px_40px_-28px_rgba(13,17,23,0.22)] backdrop-blur-md md:px-8 md:py-5">
          <div className="flex flex-wrap items-center gap-3.5">
            {!footerAvatarError && footerAvatarSrc && (
              <span className="relative inline-flex size-12 shrink-0 items-center justify-center md:size-13">
                <span
                  aria-hidden="true"
                  className="navbar-avatar-glow pointer-events-none absolute -inset-1 rounded-full"
                />
                <span
                  aria-hidden="true"
                  className="navbar-avatar-ring absolute inset-0 rounded-full"
                />
                <span className="relative flex size-[calc(100%-6px)] items-center justify-center overflow-hidden rounded-full border-2 border-[#fafafa] bg-[#0d1117]">
                  <img
                    src={footerAvatarSrc}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setFooterAvatarError(true)}
                    className="h-full w-full object-cover object-top"
                  />
                </span>
              </span>
            )}

            {!logoError && profile.logoImage && (
              <span className="brand-logo-shell relative inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl p-[2.5px] md:size-13">
                <span aria-hidden="true" className="brand-logo-ring absolute inset-[-40%]" />
                <span className="brand-logo-sweep relative flex h-full w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#061124] p-0.5">
                  <img
                    src={profile.logoImage}
                    alt={`Logo ${fullName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-full w-full rounded-[8px] object-contain"
                  />
                </span>
              </span>
            )}

            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#121212] md:text-base">
                {fullName}
              </p>
              <p className="text-xs text-[#57606a]">
                © 2026 · {displayRoleTitle}
              </p>
            </div>
          </div>
          <a
            href="#top"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#121212]/15 bg-[#fafafa] px-4 py-2 text-xs font-semibold text-[#121212] transition-colors hover:border-[#f0b90b] hover:bg-[#0d1117] hover:text-[#f0b90b] md:text-sm"
          >
            <span>{cCopy.backToTop}</span>
            <ArrowUp className="size-4" aria-hidden="true" />
          </a>
        </footer>
      </section>
    </>
  );
}
