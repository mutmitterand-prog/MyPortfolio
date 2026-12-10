import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Maximize2,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { useBodyScrollLock } from '../hooks/usePortfolioHooks';
import { UI_COPY } from '../i18n/translations';
import { PROFILE_CONFIG } from '../config/portfolioConfig';

function useQrDataUrl(targetUrl: string, size = 480) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!targetUrl) return;
    QRCode.toDataURL(targetUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0d1117',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [targetUrl, size]);

  return dataUrl;
}

async function downloadBrandedQrCard(params: {
  url: string;
  fullName: string;
  roleTitle: string;
  headerText: string;
  footerText: string;
}) {
  const { url, fullName, roleTitle, headerText, footerText } = params;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: 540,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0d1117',
      light: '#ffffff',
    },
  });

  const width = 800;
  const height = 1020;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Obsidian background
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, width, height);

  // Subtle gold top bar
  ctx.fillStyle = '#f0b90b';
  ctx.fillRect(0, 0, width, 10);

  // Header name & role
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0b90b';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(headerText, width / 2, 82);

  ctx.fillStyle = '#fafafa';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(fullName.slice(0, 32), width / 2, 138);

  ctx.fillStyle = 'rgba(250, 250, 250, 0.72)';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(roleTitle.slice(0, 48), width / 2, 178);

  // Pure white rounded card for the QR matrix
  const boxSize = 590;
  const boxX = (width - boxSize) / 2;
  const boxY = 228;
  const r = 32;

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(boxX + r, boxY);
  ctx.lineTo(boxX + boxSize - r, boxY);
  ctx.quadraticCurveTo(boxX + boxSize, boxY, boxX + boxSize, boxY + r);
  ctx.lineTo(boxX + boxSize, boxY + boxSize - r);
  ctx.quadraticCurveTo(boxX + boxSize, boxY + boxSize, boxX + boxSize - r, boxY + boxSize);
  ctx.lineTo(boxX + r, boxY + boxSize);
  ctx.quadraticCurveTo(boxX, boxY + boxSize, boxX, boxY + boxSize - r);
  ctx.lineTo(boxX, boxY + r);
  ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
  ctx.closePath();
  ctx.fill();

  ctx.drawImage(qrCanvas, boxX + 25, boxY + 25, boxSize - 50, boxSize - 50);

  // URL footer text
  ctx.fillStyle = 'rgba(250, 250, 250, 0.85)';
  ctx.font = '600 19px monospace';
  const displayUrl = url.length > 56 ? `${url.slice(0, 53)}...` : url;
  ctx.fillText(displayUrl, width / 2, 888);

  ctx.fillStyle = '#f0b90b';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(footerText, width / 2, 932);

  const link = document.createElement('a');
  const slug = fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'portfolio';
  link.href = canvas.toDataURL('image/png');
  link.download = `QR-${slug}.png`;
  link.click();
}

export function PortfolioQrInlineCard() {
  const {
    profile,
    fullName,
    language,
    resolvedPortfolioUrl,
    setQrModalOpen,
    notify,
  } = usePortfolio();
  const qCopy = UI_COPY[language].qr;
  const hCopy = UI_COPY[language].hero;
  const qrDataUrl = useQrDataUrl(resolvedPortfolioUrl, 360);
  const [copied, setCopied] = useState(false);

  if (!profile.showQrCode) return null;

  const displayRoleTitle =
    language === 'en' && profile.roleTitle === PROFILE_CONFIG.roleTitle
      ? hCopy.roleDefault
      : profile.roleTitle;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(resolvedPortfolioUrl);
      setCopied(true);
      notify(qCopy.copiedLink);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify(resolvedPortfolioUrl);
    }
  };

  return (
    <div className="mt-12 flex flex-col gap-5 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <button
          type="button"
          onClick={() => setQrModalOpen(true)}
          aria-label={qCopy.enlargeBtn}
          className="group relative size-22 shrink-0 overflow-hidden rounded-xl bg-[#ffffff] p-1.5 shadow-md transition-transform duration-200 hover:scale-105 sm:size-24"
        >
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`${qCopy.imgAlt} — ${fullName}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-[#0d1117]">
              <QrCode className="size-9" aria-hidden="true" />
            </div>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-[#0d1117]/65 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <Maximize2 className="size-4 text-[#f0b90b]" aria-hidden="true" />
          </span>
        </button>

        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f0b90b]">
            {qCopy.scanLabel}
          </p>
          <p className="mt-1 font-display text-lg font-bold text-[#fafafa]">
            {qCopy.title}
          </p>
          <p className="mt-0.5 max-w-md text-xs leading-relaxed text-white/65">
            {qCopy.subtitle}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 md:justify-end">
        <button
          type="button"
          onClick={() => setQrModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#f0b90b] px-4 py-2.5 text-xs font-bold text-[#0d1117] transition-colors hover:bg-[#FFA500] whitespace-nowrap shrink-0"
        >
          <Maximize2 className="size-3.5" aria-hidden="true" />
          <span>{qCopy.enlargeBtn}</span>
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#161b22] px-4 py-2.5 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b] whitespace-nowrap shrink-0"
        >
          {copied ? (
            <Check className="size-3.5 text-[#00FF00]" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          <span>{copied ? qCopy.copiedLink : qCopy.copyLink}</span>
        </button>
        <button
          type="button"
          onClick={() =>
            downloadBrandedQrCard({
              url: resolvedPortfolioUrl,
              fullName,
              roleTitle: displayRoleTitle,
              headerText: qCopy.cardHeader,
              footerText: qCopy.cardFooter,
            })
          }
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#161b22] px-4 py-2.5 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b] whitespace-nowrap shrink-0"
        >
          <Download className="size-3.5" aria-hidden="true" />
          <span>{qCopy.downloadPng}</span>
        </button>
      </div>
    </div>
  );
}

export function PortfolioQrModal() {
  const {
    profile,
    fullName,
    language,
    qrModalOpen,
    setQrModalOpen,
    resolvedPortfolioUrl,
    notify,
  } = usePortfolio();
  const qCopy = UI_COPY[language].qr;
  const hCopy = UI_COPY[language].hero;
  const qrDataUrl = useQrDataUrl(resolvedPortfolioUrl, 540);
  const [copied, setCopied] = useState(false);

  useBodyScrollLock(qrModalOpen);

  useEffect(() => {
    if (!qrModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [qrModalOpen, setQrModalOpen]);

  if (!qrModalOpen) return null;

  const displayRoleTitle =
    language === 'en' && profile.roleTitle === PROFILE_CONFIG.roleTitle
      ? hCopy.roleDefault
      : profile.roleTitle;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(resolvedPortfolioUrl);
      setCopied(true);
      notify(qCopy.copiedLink);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      notify(resolvedPortfolioUrl);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: fullName,
          text: `${fullName} — ${displayRoleTitle}`,
          url: resolvedPortfolioUrl,
        });
        return;
      } catch {
        // user cancelled or unavailable -> fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={qCopy.title}
      onClick={() => setQrModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1117]/80 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-[24px] border border-white/15 bg-[#0d1117] p-6 text-[#fafafa] shadow-2xl md:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#f0b90b]">
              {qCopy.scanLabel}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#fafafa]">
              {fullName}
            </h2>
            <p className="mt-0.5 text-xs text-white/65">{displayRoleTitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setQrModalOpen(false)}
            aria-label={qCopy.closeBtn}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#1e2026] text-white/80 transition-colors hover:bg-[#f0b90b] hover:text-[#0d1117]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-white/75">
          {qCopy.subtitle}
        </p>

        <div className="mx-auto mt-5 flex aspect-square max-w-[270px] items-center justify-center rounded-2xl bg-[#ffffff] p-4 shadow-[0_20px_50px_-20px_rgba(240,185,11,0.3)]">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`${qCopy.imgAlt} — ${fullName}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <QrCode className="size-24 text-[#0d1117]" aria-hidden="true" />
          )}
        </div>

        <p
          className="mt-4 truncate rounded-xl border border-white/10 bg-[#161b22] px-3 py-2 text-center font-mono text-[11px] text-white/80"
          title={resolvedPortfolioUrl}
        >
          {resolvedPortfolioUrl}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadBrandedQrCard({
                url: resolvedPortfolioUrl,
                fullName,
                roleTitle: displayRoleTitle,
                headerText: qCopy.cardHeader,
                footerText: qCopy.cardFooter,
              })
            }
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#f0b90b] px-4 py-3 text-xs font-bold text-[#0d1117] transition-colors hover:bg-[#FFA500]"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>{qCopy.downloadPng}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#161b22] px-4 py-2.5 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b]"
          >
            {copied ? (
              <Check className="size-3.5 text-[#00FF00]" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            <span>{copied ? qCopy.copiedLink : qCopy.copyLink}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#161b22] px-4 py-2.5 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b]"
          >
            <Share2 className="size-3.5" aria-hidden="true" />
            <span>{qCopy.shareBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
