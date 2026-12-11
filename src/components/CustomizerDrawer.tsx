import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import {
  Lock,
  Unlock,
  X,
  Upload,
  Copy,
  Download,
  RotateCcw,
  FileCode2,
  ShieldCheck,
  Eye,
  EyeOff,
  CloudUpload,
  ChevronDown,
  Plus,
  Trash2,
  Film,
  ImagePlus,
  ExternalLink,
} from 'lucide-react';
import { PROFILE_CONFIG } from '../config/portfolioConfig';
import { usePortfolio } from '../context/PortfolioContext';
import { useBodyScrollLock } from '../hooks/usePortfolioHooks';
import { compressImageFile } from '../utils/imageOptimizer';
import { OwnerInboxTab } from './OwnerInboxTab';

type CustomizerTab =
  | 'visibility'
  | 'identity'
  | 'contact'
  | 'proof'
  | 'projects'
  | 'showreel'
  | 'inbox';

type VisibilityKey =
  | 'showHeroKpis'
  | 'showCvButton'
  | 'showQrCode'
  | 'showSocialLinks'
  | 'showContactLocation'
  | 'showProjects'
  | 'showShowreel'
  | 'showServices'
  | 'showExpertise'
  | 'showTimeline'
  | 'showTestimonials'
  | 'showChallenge'
  | 'showBooking'
  | 'showContactForm'
  | 'showContactPhone';

const VISIBILITY_GROUPS: Array<{
  title: string;
  items: Array<{ key: VisibilityKey; label: string; hint: string }>;
}> = [
  {
    title: 'Haut de page & Profil',
    items: [
      { key: 'showHeroKpis', label: 'Chiffres clés (KPIs)', hint: 'Bandeau des 4 statistiques sous la bannière d’accueil' },
      { key: 'showCvButton', label: 'Bouton CV PDF', hint: 'Affiché dans la bannière et la section Contact' },
      { key: 'showQrCode', label: 'Code QR du portfolio', hint: 'Code QR scannable dans la bannière, Contact et Pied de page' },
      { key: 'showSocialLinks', label: 'Réseaux sociaux', hint: 'Boutons GitHub, LinkedIn et WhatsApp' },
      { key: 'showContactLocation', label: 'Ville / Localisation', hint: 'Sous le portrait et dans la carte Contact' },
    ],
  },
  {
    title: 'Sections du portfolio',
    items: [
      { key: 'showProjects', label: 'Projets sélectionnés', hint: 'Grille des projets et lien dans le menu' },
      { key: 'showShowreel', label: 'Démos vidéo', hint: 'Démos interactives et vidéos de présentation' },
      { key: 'showServices', label: 'Services', hint: 'Cartes de prestations et accompagnement' },
      { key: 'showExpertise', label: 'Pôles d’expertise', hint: 'Domaines techniques et compétences' },
      { key: 'showTimeline', label: 'Parcours & Formation', hint: 'Étapes clés du parcours académique et pro' },
      { key: 'showTestimonials', label: 'Témoignages', hint: 'Avis clients, mentors et collègues' },
      { key: 'showChallenge', label: 'Le Défi technique', hint: 'Jeu interactif et tableau d’honneur' },
      { key: 'showBooking', label: 'Rendez-vous', hint: 'Calendrier de réservation d’appel' },
    ],
  },
  {
    title: 'Contact direct',
    items: [
      { key: 'showContactForm', label: 'Formulaire de message', hint: 'Envoi direct vers votre boîte reçue' },
      { key: 'showContactPhone', label: 'Numéro de téléphone', hint: 'Carte téléphone et menu mobile' },
    ],
  },
];

export function CustomizerDrawer() {
  const {
    profile,
    projects,
    showreels,
    timeline,
    testimonials,
    services,
    expertise,
    customizerOpen,
    setCustomizerOpen,
    updateProfile,
    updateProjectOverride,
    addCustomProject,
    removeCustomProject,
    isCustomProject,
    updateShowreelOverride,
    addCustomShowreel,
    removeCustomShowreel,
    isCustomShowreel,
    updateTimelineOverride,
    updateTestimonialOverride,
    updateServiceOverride,
    updateExpertiseOverride,
    publishConfigToServer,
    resetServerConfig,
    resetAll,
    notify,
    toastMessage,
    firebaseUser,
    isOwnerAuthenticated,
    isEmbeddedIframe,
    signInOwnerWithGoogle,
    signInOwnerWithRedirect,
    signOutOwner,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<CustomizerTab>('visibility');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({
    showProjects: true,
    showShowreel: true,
  });

  // Strict in-memory owner session token OR verified Firebase Google session
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const isUnlocked = isOwnerAuthenticated || Boolean(adminToken);

  useBodyScrollLock(customizerOpen);

  const handleCloseDrawer = () => {
    setCustomizerOpen(false);
    // Wipe manual secret token from memory on drawer close
    setAdminToken(null);
    setTokenInput('');
    setAuthError(null);
  };

  const handleLockOwner = async () => {
    setAdminToken(null);
    setTokenInput('');
    setAuthError(null);
    if (isOwnerAuthenticated) {
      await signOutOwner();
    }
    notify('Espace propriétaire verrouillé.');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && customizerOpen) {
        setCustomizerOpen(false);
        setAdminToken(null);
        setTokenInput('');
        setAuthError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [customizerOpen, setCustomizerOpen]);

  const handleVerifyOwner = async (e: FormEvent) => {
    e.preventDefault();
    const candidate = tokenInput.trim();
    if (!candidate) {
      setAuthError('Saisissez votre jeton ADMIN_INBOX_TOKEN.');
      return;
    }
    setVerifying(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { Authorization: `Bearer ${candidate}` },
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        setAuthError(
          'Connexion par jeton indisponible sur hébergement statique (Netlify). Utilisez « Connexion avec Google ».'
        );
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setAuthError(
          res.status === 401
            ? 'Jeton incorrect. Accès refusé.'
            : data.error || 'Vérification impossible.'
        );
        return;
      }
      setAdminToken(candidate);
      setTokenInput('');
      notify('Espace propriétaire déverrouillé.');
    } catch {
      setAuthError('Erreur réseau lors de la vérification.');
    } finally {
      setVerifying(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (googleSigningIn) return;
    setGoogleSigningIn(true);
    setAuthError(null);
    const res = await signInOwnerWithGoogle();
    setGoogleSigningIn(false);
    if (!res.ok) {
      setAuthError(res.error || 'Connexion Google refusée.');
      return;
    }
    notify('Connecté avec Google · Synchronisation Cloud active.');
  };

  const handleGoogleRedirectLogin = async () => {
    if (googleSigningIn) return;
    setGoogleSigningIn(true);
    setAuthError(null);
    const res = await signInOwnerWithRedirect();
    if (!res.ok) {
      setGoogleSigningIn(false);
      setAuthError(res.error || 'Connexion Google impossible.');
    }
  };

  const handlePublishToServer = async () => {
    if (!isUnlocked || publishing) return;
    setPublishing(true);
    const res = await publishConfigToServer(adminToken);
    setPublishing(false);
    if (res.ok) {
      notify(
        isOwnerAuthenticated
          ? 'Publié dans le cloud ! Votre portfolio public est mis à jour en temps réel.'
          : 'Enregistré sur le serveur !'
      );
    } else {
      notify(res.error || 'Impossible de publier.');
    }
  };

  const handleResetAllSecure = async () => {
    resetAll();
    if (isUnlocked) {
      await resetServerConfig(adminToken);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15_000_000) {
      notify('Image trop lourde (max 15 Mo).');
      return;
    }
    setUploadingKey('profile-portrait');
    try {
      const optimized = await compressImageFile(file, {
        maxDimension: 760,
        maxDataUrlLength: 135_000,
      });
      const shouldSyncAvatar =
        !profile.avatarImage ||
        profile.avatarImage === PROFILE_CONFIG.avatarImage ||
        profile.avatarImage.startsWith('/uploads/');
      updateProfile({
        portraitImage: optimized,
        ...(shouldSyncAvatar ? { avatarImage: optimized } : {}),
      });
      notify('Photo prête ! Cliquez sur Publier en bas pour l’enregistrer partout.');
    } catch {
      notify('Impossible de traiter cette image. Essayez un fichier JPG, PNG ou WebP.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15_000_000) {
      notify('Image trop lourde (max 15 Mo).');
      return;
    }
    setUploadingKey('profile-avatar');
    try {
      const optimized = await compressImageFile(file, {
        maxDimension: 280,
        maxDataUrlLength: 45_000,
      });
      updateProfile({ avatarImage: optimized });
      notify('Photo du bandeau prête ! Cliquez sur Publier pour l’enregistrer partout.');
    } catch {
      notify('Impossible de traiter cette image.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10_000_000) {
      notify('Logo trop lourd (max 10 Mo).');
      return;
    }
    setUploadingKey('profile-logo');
    try {
      const optimized = await compressImageFile(file, {
        maxDimension: 320,
        maxDataUrlLength: 55_000,
        preserveAlpha: true,
      });
      updateProfile({ logoImage: optimized });
      notify('Logo prêt ! Cliquez sur Publier pour l’enregistrer partout.');
    } catch {
      notify('Impossible de traiter ce logo.');
    } finally {
      setUploadingKey(null);
    }
  };

  const uploadMediaToServer = async (file: File, key: string): Promise<string | null> => {
    const bearer =
      adminToken ||
      (isOwnerAuthenticated && firebaseUser
        ? await firebaseUser.getIdToken().catch(() => '')
        : '');
    if (!bearer) return null;
    setUploadingKey(key);
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${bearer}`,
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: file,
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        notify(
          'Téléversement vidéo direct indisponible sur Netlify : collez un lien YouTube, Vimeo ou .mp4'
        );
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        notify(data.error || 'Échec du téléversement du fichier.');
        return null;
      }
      return data.url;
    } catch {
      notify('Erreur réseau pendant le téléversement.');
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const handleProjectImageUpload = async (projectId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15_000_000) {
      notify('Photo trop lourde (max 15 Mo).');
      return;
    }
    setUploadingKey(`proj-img-${projectId}`);
    try {
      const optimized = await compressImageFile(file, {
        maxDimension: 840,
        maxDataUrlLength: 85_000,
      });
      updateProjectOverride(projectId, { image: optimized });
      notify('Photo du projet prête ! Cliquez sur Publier pour l’enregistrer.');
    } catch {
      notify('Impossible de traiter cette photo de projet.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleProjectVideoUpload = async (projectId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 50_000_000) {
      notify('Vidéo trop lourde (max 50 Mo). Pour plus lourd, collez un lien YouTube/Vimeo ou MP4.');
      return;
    }
    const uploadedUrl = await uploadMediaToServer(file, `proj-vid-${projectId}`);
    if (uploadedUrl) {
      updateProjectOverride(projectId, { videoUrl: uploadedUrl });
      notify('Vidéo du projet importée (cliquez sur Publier pour l’enregistrer).');
    }
  };

  const handleShowreelVideoUpload = async (reelId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 50_000_000) {
      notify('Vidéo trop lourde (max 50 Mo). Pour plus lourd, collez un lien YouTube/Vimeo ou MP4.');
      return;
    }
    const uploadedUrl = await uploadMediaToServer(file, `reel-vid-${reelId}`);
    if (uploadedUrl) {
      updateShowreelOverride(reelId, { videoPlaceholder: uploadedUrl });
      notify('Vidéo Motion Design importée (cliquez sur Publier pour l’enregistrer).');
    }
  };

  const handleShowreelPosterUpload = async (reelId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15_000_000) {
      notify('Miniature trop lourde (max 15 Mo).');
      return;
    }
    setUploadingKey(`reel-img-${reelId}`);
    try {
      const optimized = await compressImageFile(file, {
        maxDimension: 840,
        maxDataUrlLength: 85_000,
      });
      updateShowreelOverride(reelId, { posterImage: optimized });
      notify('Miniature prête ! Cliquez sur Publier pour l’enregistrer.');
    } catch {
      notify('Impossible de traiter cette miniature.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleCvUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900_000) {
      notify('PDF trop volumineux pour stockage direct (préférez une URL https://...).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ cvUrl: reader.result });
        notify('CV PDF chargé (cliquez sur Publier pour l’enregistrer en ligne).');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyTsConfig = async () => {
    const tsSnippet = `// Extrait prêt à coller dans src/config/portfolioConfig.ts
export const PROFILE_CONFIG = {
  firstName: ${JSON.stringify(profile.firstName)},
  lastName: ${JSON.stringify(profile.lastName)},
  fullName: ${JSON.stringify(`${profile.firstName} ${profile.lastName}`.trim())},
  nickname: ${JSON.stringify(profile.nickname)},
  roleTitle: ${JSON.stringify(profile.roleTitle)},
  academicSubtitle: ${JSON.stringify(profile.academicSubtitle)},
  availabilityLabel: ${JSON.stringify(profile.availabilityLabel)},
  availabilityShort: 'Disponible',
  bio: ${JSON.stringify(profile.bio)},
  portraitImage: ${JSON.stringify(profile.portraitImage.startsWith('data:') ? '/images/mon-portrait.jpg' : profile.portraitImage)},
  avatarImage: ${JSON.stringify(profile.avatarImage.startsWith('data:') ? '/images/mon-avatar.jpg' : profile.avatarImage)},
  logoImage: ${JSON.stringify(profile.logoImage.startsWith('data:') ? '/images/mon-logo.png' : profile.logoImage)},
  portraitPlaceholderLabel: ${JSON.stringify(profile.nickname)},
  cvUrlPlaceholder: ${JSON.stringify(profile.cvUrl.startsWith('data:') ? '/mon-cv.pdf' : profile.cvUrl)},
  email: ${JSON.stringify(profile.email)},
  phone: ${JSON.stringify(profile.phone)},
  location: ${JSON.stringify(profile.location)},
  targetScore: ${profile.targetScore},
  targetScoreLabel: '${profile.targetScore} pts',
  socials: {
    github: { label: 'GitHub', urlPlaceholder: ${JSON.stringify(profile.githubUrl)}, href: ${JSON.stringify(profile.githubUrl)} },
    linkedin: { label: 'LinkedIn', urlPlaceholder: ${JSON.stringify(profile.linkedinUrl)}, href: ${JSON.stringify(profile.linkedinUrl)} },
    whatsapp: { label: 'WhatsApp', urlPlaceholder: ${JSON.stringify(profile.whatsappUrl)}, href: ${JSON.stringify(profile.whatsappUrl)} },
  },
  booking: {
    calLinkPlaceholder: ${JSON.stringify(profile.calLink)},
    duration: '30 min par appel',
    platform: 'Google Meet',
    confirmation: 'Confirmation par email',
    commitment: 'Sans engagement',
  },
} as const;

export const TIMELINE_ITEMS = ${JSON.stringify(timeline, null, 2)};

export const TESTIMONIALS_LIST = ${JSON.stringify(testimonials, null, 2)};

export const PROJECTS_LIST = ${JSON.stringify(projects, null, 2)};`;

    try {
      await navigator.clipboard.writeText(tsSnippet);
      notify('Extrait TypeScript copié dans le presse-papiers.');
    } catch {
      notify('Copie bloquée par le navigateur — utilisez Exporter JSON.');
    }
  };

  const handleCopyJson = async () => {
    const payload = { profile, timeline, testimonials, projects, showreels };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      notify('Configuration JSON copiée dans le presse-papiers.');
    } catch {
      notify('Copie bloquée par le navigateur — utilisez Exporter.');
    }
  };

  const handleShowAllVisibility = () => {
    updateProfile({
      showHeroKpis: true,
      showCvButton: true,
      showQrCode: true,
      showSocialLinks: true,
      showContactLocation: true,
      showProjects: true,
      showShowreel: true,
      showServices: true,
      showExpertise: true,
      showTimeline: true,
      showTestimonials: true,
      showChallenge: true,
      showBooking: true,
      showContactForm: true,
      showContactPhone: true,
    });
    projects.forEach((p) => {
      if (p.hidden) updateProjectOverride(p.id, { hidden: false });
    });
    showreels.forEach((s) => {
      if (s.hidden) updateShowreelOverride(s.id, { hidden: false });
    });
    timeline.forEach((t) => {
      if (t.hidden) updateTimelineOverride(t.id, { hidden: false });
    });
    testimonials.forEach((t) => {
      if (t.hidden) updateTestimonialOverride(t.id, { hidden: false });
    });
    services.forEach((s) => {
      if (s.hidden) updateServiceOverride(s.id, { hidden: false });
    });
    expertise.forEach((d) => {
      if (d.hidden) updateExpertiseOverride(d.index, { hidden: false });
    });
    notify('Toutes les sections et cartes sont maintenant visibles.');
  };

  const handleEssentialOnlyVisibility = () => {
    updateProfile({
      showHeroKpis: false,
      showCvButton: false,
      showQrCode: true,
      showSocialLinks: false,
      showContactLocation: false,
      showProjects: false,
      showShowreel: false,
      showServices: false,
      showExpertise: false,
      showTimeline: false,
      showTestimonials: false,
      showChallenge: false,
      showBooking: false,
      showContactForm: true,
      showContactPhone: false,
    });
    notify('Mode Essentiel activé (Présentation + Contact direct uniquement).');
  };

  const handleDownloadJson = () => {
    const payload = { profile, timeline, testimonials, projects, showreels };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-config.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Fichier portfolio-config.json téléchargé.');
  };

  return (
    <>
      {/* Discreet Owner Lock Trigger (no public editor/export advertised to visitors) */}
      <button
        type="button"
        onClick={() => setCustomizerOpen(true)}
        aria-label="Espace propriétaire protégé"
        title="Espace propriétaire"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0d1117]/90 px-3 py-2 text-[11px] font-semibold text-white/75 shadow-lg backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#f0b90b] hover:text-[#f0b90b] md:bottom-6 md:right-6"
      >
        <Lock className="size-3.5 text-[#f0b90b]" aria-hidden="true" />
        <span>Admin</span>
      </button>

      {/* Global Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-4 z-50 max-w-sm rounded-xl border border-[#f0b90b]/50 bg-[#0d1117] px-4 py-3 text-xs font-medium text-[#fafafa] shadow-2xl md:bottom-6 md:left-6"
        >
          {toastMessage}
        </div>
      )}

      {/* Protected Slide-Over Owner Drawer */}
      {customizerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Espace propriétaire protégé"
          onClick={handleCloseDrawer}
          className="fixed inset-0 z-50 flex justify-end bg-[#0d1117]/75 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col border-l border-white/15 bg-[#161b22] text-[#fafafa] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#0d1117] px-5 py-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#f0b90b]">
                  {isUnlocked ? 'Session propriétaire vérifiée' : 'Accès restreint'}
                </p>
                <h2 className="font-display text-lg font-bold text-[#fafafa]">
                  {isUnlocked ? 'Administration & Boîte reçue' : 'Espace Propriétaire'}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {isUnlocked && (
                  <button
                    type="button"
                    onClick={handleLockOwner}
                    aria-label="Verrouiller"
                    title="Verrouiller"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#1e2026] px-3 text-xs font-semibold text-white/80 hover:border-red-400/50 hover:text-red-300"
                  >
                    <Lock className="size-3.5" aria-hidden="true" />
                    <span>Verrouiller</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  aria-label="Fermer le panneau"
                  className="inline-flex size-9 items-center justify-center rounded-full bg-[#1e2026] text-[#fafafa] hover:bg-[#f0b90b] hover:text-[#0d1117]"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {!isUnlocked ? (
              /* Owner Auth Gate: Google Sign-In for live Firestore sync or ADMIN_INBOX_TOKEN */
              <div className="flex flex-1 flex-col justify-center overflow-y-auto p-6">
                <div className="rounded-2xl border border-[#f0b90b]/30 bg-[#0d1117] p-6">
                  <div className="flex items-start gap-3">
                    <div className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f0b90b]/15 text-[#f0b90b]">
                      <ShieldCheck className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#fafafa]">
                        Authentification requise
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/70">
                        Connectez-vous avec votre compte Google propriétaire pour synchroniser vos
                        modifications, messages et rendez-vous en direct sur le lien public.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={googleSigningIn}
                    onClick={handleGoogleLogin}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#fafafa] px-4 py-3 text-xs font-bold text-[#0d1117] transition-colors hover:bg-[#f0b90b] disabled:opacity-60"
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    <span>
                      {googleSigningIn
                        ? 'Connexion Google en cours...'
                        : 'Connexion avec Google (mutmitterand@gmail.com)'}
                    </span>
                  </button>

                  {isEmbeddedIframe ? (
                    <a
                      href={typeof window !== 'undefined' ? window.location.href : '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#161b22] px-4 py-2.5 text-[11px] font-semibold text-white/85 transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b]"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      <span>Ouvrir dans un nouvel onglet (si la fenêtre se ferme)</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={googleSigningIn}
                      onClick={handleGoogleRedirectLogin}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#161b22] px-4 py-2.5 text-[11px] font-semibold text-white/80 transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b] disabled:opacity-60"
                    >
                      <span>Connexion par redirection (si la popup se ferme)</span>
                    </button>
                  )}

                  <div className="my-5 flex items-center gap-3">
                    <span className="h-px flex-1 bg-white/10" />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-white/40">
                      ou jeton serveur
                    </span>
                    <span className="h-px flex-1 bg-white/10" />
                  </div>

                  <form onSubmit={handleVerifyOwner} className="space-y-4">
                    <div>
                      <label
                        htmlFor="owner-gate-token"
                        className="block font-mono text-[11px] text-white/70"
                      >
                        ADMIN_INBOX_TOKEN
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="owner-gate-token"
                          type={showToken ? 'text' : 'password'}
                          autoComplete="off"
                          spellCheck={false}
                          value={tokenInput}
                          onChange={(e) => setTokenInput(e.target.value)}
                          placeholder="Saisissez votre jeton secret..."
                          className="w-full rounded-xl border border-white/15 bg-[#161b22] py-3 pl-3.5 pr-10 font-mono text-xs text-[#fafafa] placeholder:text-white/35 focus:border-[#f0b90b] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowToken((prev) => !prev)}
                          aria-label={showToken ? 'Masquer le jeton' : 'Afficher le jeton'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/55 hover:text-[#f0b90b]"
                        >
                          {showToken ? (
                            <EyeOff className="size-4" aria-hidden="true" />
                          ) : (
                            <Eye className="size-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {authError && (
                      <p
                        role="alert"
                        className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
                      >
                        {authError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={verifying}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1e2026] px-4 py-3 text-xs font-bold text-[#fafafa] transition-colors hover:border-[#f0b90b] hover:text-[#f0b90b] disabled:opacity-60"
                    >
                      <Unlock className="size-4" aria-hidden="true" />
                      <span>
                        {verifying ? 'Vérification sur le serveur...' : 'Déverrouiller avec jeton'}
                      </span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <>
                {/* Tabs */}
                <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 bg-[#121212] px-5 py-3">
                  {(
                    [
                      { id: 'visibility', label: 'Visibilité' },
                      { id: 'identity', label: 'Identité & CV' },
                      { id: 'contact', label: 'Réseaux' },
                      { id: 'proof', label: 'Parcours & Avis' },
                      { id: 'projects', label: 'Projets' },
                      { id: 'showreel', label: 'Démos vidéo' },
                      { id: 'inbox', label: 'Boîte reçue' },
                    ] as const
                  ).map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-[#f0b90b] text-[#0d1117]'
                            : 'bg-[#1e2026] text-white/75 hover:text-[#fafafa]'
                        }`}
                      >
                        {tab.id === 'visibility' && (
                          <Eye className="size-3.5" aria-hidden="true" />
                        )}
                        {tab.id === 'inbox' && (
                          <ShieldCheck className="size-3.5" aria-hidden="true" />
                        )}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Scrollable Fields */}
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {activeTab === 'visibility' && (
                    <div className="space-y-5">
                      <div className="rounded-xl border border-[#f0b90b]/30 bg-[#0d1117] p-4">
                        <p className="text-xs leading-relaxed text-white/80">
                          Masquez les sections ou éléments dont vous n’avez pas encore saisi les
                          informations, puis cliquez sur <strong className="text-[#f0b90b]">Publier</strong>{' '}
                          en bas pour appliquer en ligne.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleShowAllVisibility}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f0b90b] px-3 py-1.5 text-xs font-bold text-[#0d1117] hover:bg-[#FFA500]"
                          >
                            <Eye className="size-3.5" aria-hidden="true" />
                            <span>Tout afficher</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleEssentialOnlyVisibility}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1e2026] px-3 py-1.5 text-xs font-semibold text-white/85 hover:border-[#f0b90b] hover:text-[#fafafa]"
                          >
                            <EyeOff className="size-3.5" aria-hidden="true" />
                            <span>Essentiel uniquement</span>
                          </button>
                        </div>
                      </div>

                      {VISIBILITY_GROUPS.map((group) => (
                        <div key={group.title} className="space-y-2.5">
                          <p className="font-mono text-xs uppercase tracking-wider text-[#f0b90b]">
                            {group.title}
                          </p>
                          <div className="space-y-2">
                            {group.items.map((item) => {
                              const isVisible = profile[item.key];
                              const cardItems: Array<{
                                id: string;
                                label: string;
                                sub?: string;
                                hidden: boolean;
                                onToggle: (nextHidden: boolean) => void;
                              }> | null =
                                item.key === 'showProjects'
                                  ? projects.map((p, idx) => ({
                                      id: p.id,
                                      label: p.title,
                                      sub: `Projet 0${idx + 1} · ${p.categoryLabel}`,
                                      hidden: Boolean(p.hidden),
                                      onToggle: (nextHidden) =>
                                        updateProjectOverride(p.id, { hidden: nextHidden }),
                                    }))
                                  : item.key === 'showShowreel'
                                    ? showreels.map((s, idx) => ({
                                        id: s.id,
                                        label: s.title,
                                        sub: `Démo vidéo 0${idx + 1} · ${s.tag}`,
                                        hidden: Boolean(s.hidden),
                                        onToggle: (nextHidden) =>
                                          updateShowreelOverride(s.id, { hidden: nextHidden }),
                                      }))
                                    : item.key === 'showServices'
                                      ? services.map((s) => ({
                                          id: s.id,
                                          label: s.title,
                                          sub: `Service ${s.index}`,
                                          hidden: Boolean(s.hidden),
                                          onToggle: (nextHidden) =>
                                            updateServiceOverride(s.id, { hidden: nextHidden }),
                                        }))
                                      : item.key === 'showExpertise'
                                        ? expertise.map((d) => ({
                                            id: d.index,
                                            label: d.title,
                                            sub: `Domaine ${d.index}`,
                                            hidden: Boolean(d.hidden),
                                            onToggle: (nextHidden) =>
                                              updateExpertiseOverride(d.index, {
                                                hidden: nextHidden,
                                              }),
                                          }))
                                        : item.key === 'showTimeline'
                                          ? timeline.map((t, idx) => ({
                                              id: t.id,
                                              label: t.title,
                                              sub: `Étape 0${idx + 1} · ${t.period}`,
                                              hidden: Boolean(t.hidden),
                                              onToggle: (nextHidden) =>
                                                updateTimelineOverride(t.id, {
                                                  hidden: nextHidden,
                                                }),
                                            }))
                                          : item.key === 'showTestimonials'
                                            ? testimonials.map((t, idx) => ({
                                                id: t.id,
                                                label: t.author,
                                                sub: `Témoignage 0${idx + 1} · ${t.projectContext}`,
                                                hidden: Boolean(t.hidden),
                                                onToggle: (nextHidden) =>
                                                  updateTestimonialOverride(t.id, {
                                                    hidden: nextHidden,
                                                  }),
                                              }))
                                            : null;

                              const visibleCardsCount = cardItems
                                ? cardItems.filter((c) => !c.hidden).length
                                : 0;
                              const isExpanded = Boolean(expandedCards[item.key]);

                              return (
                                <div
                                  key={item.key}
                                  className="rounded-xl border border-white/10 bg-[#0d1117] px-3.5 py-2.5"
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="text-sm font-semibold text-[#fafafa]">
                                        {item.label}
                                      </p>
                                      <p className="text-[11px] text-white/55">{item.hint}</p>
                                    </div>
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={isVisible}
                                      onClick={() => updateProfile({ [item.key]: !isVisible })}
                                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                                        isVisible
                                          ? 'bg-[#f0b90b] text-[#0d1117]'
                                          : 'bg-[#1e2026] text-white/65 hover:text-[#fafafa]'
                                      }`}
                                    >
                                      {isVisible ? (
                                        <>
                                          <Eye className="size-3.5" aria-hidden="true" />
                                          <span>Visible</span>
                                        </>
                                      ) : (
                                        <>
                                          <EyeOff className="size-3.5" aria-hidden="true" />
                                          <span>Masqué</span>
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {cardItems && (
                                    <div className="mt-2.5 border-t border-white/10 pt-2">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedCards((prev) => ({
                                              ...prev,
                                              [item.key]: !prev[item.key],
                                            }))
                                          }
                                          aria-expanded={isExpanded}
                                          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#f0b90b] hover:text-[#FFA500]"
                                        >
                                          <ChevronDown
                                            className={`size-3.5 transition-transform ${
                                              isExpanded ? 'rotate-180' : ''
                                            }`}
                                            aria-hidden="true"
                                          />
                                          <span>
                                            Choisir les cartes ({visibleCardsCount}/
                                            {cardItems.length})
                                          </span>
                                        </button>

                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              cardItems.forEach((c) => {
                                                if (c.hidden) c.onToggle(false);
                                              });
                                            }}
                                            className="rounded px-2 py-0.5 font-mono text-[10px] text-white/70 hover:bg-white/10 hover:text-[#fafafa]"
                                          >
                                            Tout afficher
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              cardItems.forEach((c) => {
                                                if (!c.hidden) c.onToggle(true);
                                              });
                                            }}
                                            className="rounded px-2 py-0.5 font-mono text-[10px] text-white/70 hover:bg-white/10 hover:text-[#fafafa]"
                                          >
                                            Tout masquer
                                          </button>
                                        </div>
                                      </div>

                                      {isExpanded && (
                                        <div className="mt-2.5 space-y-1.5">
                                          {!isVisible && (
                                            <p className="rounded-lg bg-[#161b22] px-2.5 py-1.5 text-[11px] text-amber-300/90">
                                              La section entière est actuellement masquée ci-dessus.
                                            </p>
                                          )}
                                          {cardItems.map((card) => (
                                            <div
                                              key={card.id}
                                              className={`flex items-center justify-between gap-2.5 rounded-lg border border-white/10 bg-[#161b22] px-3 py-2 transition-opacity ${
                                                card.hidden ? 'opacity-55' : ''
                                              }`}
                                            >
                                              <div className="min-w-0">
                                                {card.sub && (
                                                  <p className="font-mono text-[10px] text-[#f0b90b]/85">
                                                    {card.sub}
                                                  </p>
                                                )}
                                                <p className="truncate text-xs font-medium text-[#fafafa]">
                                                  {card.label}
                                                </p>
                                              </div>
                                              <button
                                                type="button"
                                                role="switch"
                                                aria-checked={!card.hidden}
                                                onClick={() => card.onToggle(!card.hidden)}
                                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                                  !card.hidden
                                                    ? 'bg-[#f0b90b] text-[#0d1117]'
                                                    : 'bg-[#1e2026] text-white/65 hover:text-[#fafafa]'
                                                }`}
                                              >
                                                {!card.hidden ? (
                                                  <>
                                                    <Eye className="size-3" aria-hidden="true" />
                                                    <span>Visible</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <EyeOff className="size-3" aria-hidden="true" />
                                                    <span>Masqué</span>
                                                  </>
                                                )}
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'identity' && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-mono text-[11px] text-white/70">Prénom</label>
                          <input
                            type="text"
                            value={profile.firstName}
                            onChange={(e) => updateProfile({ firstName: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[11px] text-white/70">Nom</label>
                          <input
                            type="text"
                            value={profile.lastName}
                            onChange={(e) => updateProfile({ lastName: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-mono text-[11px] text-white/70">Surnom</label>
                          <input
                            type="text"
                            value={profile.nickname}
                            onChange={(e) => updateProfile({ nickname: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[11px] text-white/70">
                            Ville / Pays
                          </label>
                          <input
                            type="text"
                            value={profile.location}
                            onChange={(e) => updateProfile({ location: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="block font-mono text-[11px] text-white/70">
                            Photo principale (Bannière d’accueil)
                          </label>
                          {profile.portraitImage.startsWith('data:') && (
                            <button
                              type="button"
                              onClick={() => updateProfile({ portraitImage: '' })}
                              className="font-mono text-[10px] text-white/55 hover:text-red-300"
                            >
                              Retirer / saisir URL
                            </button>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          {profile.portraitImage && (
                            <img
                              src={profile.portraitImage}
                              alt=""
                              className="size-9 shrink-0 rounded-lg border border-white/15 object-cover object-top"
                            />
                          )}
                          <input
                            type="text"
                            value={
                              profile.portraitImage.startsWith('data:')
                                ? 'Photo importée (prête pour le cloud)'
                                : profile.portraitImage
                            }
                            readOnly={profile.portraitImage.startsWith('data:')}
                            onChange={(e) => updateProfile({ portraitImage: e.target.value })}
                            placeholder="https://..."
                            className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1e2026] px-3 py-2 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                            <Upload className="size-3.5" aria-hidden="true" />
                            <span>
                              {uploadingKey === 'profile-portrait' ? 'Envoi...' : 'Importer'}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handlePhotoUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>

                        <div className="mt-2.5 rounded-lg border border-white/10 bg-[#0d1117] p-3">
                          <span className="block font-mono text-[11px] uppercase tracking-wider text-white/75">
                            Style d’affichage (5 styles au choix)
                          </span>
                          <div className="mt-2 grid gap-1.5">
                            {[
                              {
                                id: 'editorial-right' as const,
                                label: '1. Fond éditorial à droite (Recommandé)',
                                desc: 'Photo très visible à droite, textes calés à gauche sans masquer le visage',
                              },
                              {
                                id: 'cinematic-dark' as const,
                                label: '2. Cinéma sombre (Noir & Or)',
                                desc: 'Fond obsidienne contrasté avec lettrage doré et photo à droite',
                              },
                              {
                                id: 'split-glass' as const,
                                label: '3. Panneau vitré (50/50 sans cadre)',
                                desc: 'Portrait pleine hauteur en couleur vive avec fondu doux au centre',
                              },
                              {
                                id: 'backdrop' as const,
                                label: '4. Fond transparent centré',
                                desc: 'Portrait intégré au centre sous le nom avec halo doré renforcé',
                              },
                              {
                                id: 'framed' as const,
                                label: '5. Cadre studio (Classique)',
                                desc: 'Carte portrait 3:4 séparée au centre avec effet couleur au survol',
                              },
                            ].map((option) => {
                              const active = (profile.heroPortraitMode ?? 'editorial-right') === option.id;
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  onClick={() => updateProfile({ heroPortraitMode: option.id })}
                                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                                    active
                                      ? 'border-[#f0b90b] bg-[#f0b90b]/15 text-[#fafafa]'
                                      : 'border-white/10 bg-[#161b22]/70 text-white/75 hover:border-white/25 hover:text-[#fafafa]'
                                  }`}
                                >
                                  <span
                                    className={`text-xs font-semibold ${
                                      active ? 'text-[#f0b90b]' : 'text-[#fafafa]'
                                    }`}
                                  >
                                    {option.label}
                                  </span>
                                  <span className="mt-0.5 text-[11px] leading-snug text-white/60">
                                    {option.desc}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="block font-mono text-[11px] text-white/70">
                            Photo du bandeau en haut (cercle animé)
                          </label>
                          {profile.avatarImage.startsWith('data:') && (
                            <button
                              type="button"
                              onClick={() => updateProfile({ avatarImage: '' })}
                              className="font-mono text-[10px] text-white/55 hover:text-red-300"
                            >
                              Retirer / saisir URL
                            </button>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          {profile.avatarImage && (
                            <img
                              src={profile.avatarImage}
                              alt=""
                              className="size-9 shrink-0 rounded-full border border-white/15 object-cover object-top"
                            />
                          )}
                          <input
                            type="text"
                            value={
                              profile.avatarImage.startsWith('data:')
                                ? 'Avatar importé (prêt pour le cloud)'
                                : profile.avatarImage
                            }
                            readOnly={profile.avatarImage.startsWith('data:')}
                            onChange={(e) => updateProfile({ avatarImage: e.target.value })}
                            placeholder="https://..."
                            className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1e2026] px-3 py-2 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                            <Upload className="size-3.5" aria-hidden="true" />
                            <span>
                              {uploadingKey === 'profile-avatar' ? 'Envoi...' : 'Avatar'}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleAvatarUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="block font-mono text-[11px] text-white/70">
                            Logo de marque (Intro, Portrait &amp; Pied de page)
                          </label>
                          {profile.logoImage.startsWith('data:') && (
                            <button
                              type="button"
                              onClick={() => updateProfile({ logoImage: '' })}
                              className="font-mono text-[10px] text-white/55 hover:text-red-300"
                            >
                              Retirer / saisir URL
                            </button>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          {profile.logoImage && (
                            <img
                              src={profile.logoImage}
                              alt=""
                              className="size-9 shrink-0 rounded-lg border border-white/15 bg-[#0d1117] object-contain p-0.5"
                            />
                          )}
                          <input
                            type="text"
                            value={
                              profile.logoImage.startsWith('data:')
                                ? 'Logo importé (prêt pour le cloud)'
                                : profile.logoImage
                            }
                            readOnly={profile.logoImage.startsWith('data:')}
                            onChange={(e) => updateProfile({ logoImage: e.target.value })}
                            placeholder="https://..."
                            className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1e2026] px-3 py-2 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                            <Upload className="size-3.5" aria-hidden="true" />
                            <span>
                              {uploadingKey === 'profile-logo' ? 'Envoi...' : 'Logo'}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleLogoUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          CV PDF (URL ou importer un fichier .pdf)
                        </label>
                        <div className="mt-1 flex items-center gap-2">
                          <input
                            type="text"
                            value={profile.cvUrl}
                            onChange={(e) => updateProfile({ cvUrl: e.target.value })}
                            placeholder="https://.../mon-cv.pdf"
                            className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1e2026] px-3 py-2 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                            <Upload className="size-3.5" aria-hidden="true" />
                            <span>PDF</span>
                            <input
                              type="file"
                              accept="application/pdf"
                              onChange={handleCvUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          Titre professionnel
                        </label>
                        <input
                          type="text"
                          value={profile.roleTitle}
                          onChange={(e) => updateProfile({ roleTitle: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          Formation / Diplôme
                        </label>
                        <input
                          type="text"
                          value={profile.academicSubtitle}
                          onChange={(e) => updateProfile({ academicSubtitle: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          Présentation courte
                        </label>
                        <textarea
                          rows={3}
                          value={profile.bio}
                          onChange={(e) => updateProfile({ bio: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 border-t border-white/10 pt-3">
                        <div>
                          <label className="block font-mono text-[10px] text-white/65">
                            Expérience
                          </label>
                          <input
                            type="text"
                            value={profile.yearsExp}
                            onChange={(e) => updateProfile({ yearsExp: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-2.5 py-1.5 font-mono text-xs text-[#fafafa]"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[10px] text-white/65">
                            Projets livrés
                          </label>
                          <input
                            type="text"
                            value={profile.deliveredCount}
                            onChange={(e) => updateProfile({ deliveredCount: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-2.5 py-1.5 font-mono text-xs text-[#fafafa]"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[10px] text-white/65">
                            Délai réponse
                          </label>
                          <input
                            type="text"
                            value={profile.responseTime}
                            onChange={(e) => updateProfile({ responseTime: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-2.5 py-1.5 font-mono text-xs text-[#fafafa]"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'contact' && (
                    <>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          Email professionnel
                        </label>
                        <input
                          type="email"
                          value={profile.email}
                          onChange={(e) => updateProfile({ email: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">Téléphone</label>
                        <input
                          type="text"
                          value={profile.phone}
                          onChange={(e) => updateProfile({ phone: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          URL GitHub (ex : https://github.com/votre-profil)
                        </label>
                        <input
                          type="url"
                          value={profile.githubUrl}
                          onChange={(e) => updateProfile({ githubUrl: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          URL LinkedIn (ex : https://linkedin.com/in/votre-profil)
                        </label>
                        <input
                          type="url"
                          value={profile.linkedinUrl}
                          onChange={(e) => updateProfile({ linkedinUrl: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          URL WhatsApp (ex : https://wa.me/33600000000)
                        </label>
                        <input
                          type="url"
                          value={profile.whatsappUrl}
                          onChange={(e) => updateProfile({ whatsappUrl: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          Lien agenda Cal.com / Calendly (https://...)
                        </label>
                        <input
                          type="url"
                          value={profile.calLink}
                          onChange={(e) => updateProfile({ calLink: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          Lien public du Portfolio pour le Code QR (optionnel)
                        </label>
                        <input
                          type="url"
                          value={profile.portfolioUrl}
                          onChange={(e) => updateProfile({ portfolioUrl: e.target.value })}
                          placeholder="Laisser vide = utilise automatiquement l’URL actuelle"
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-white/50">
                          Si vide, le QR encode automatiquement l’adresse web du site ouvert.
                        </p>
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] text-white/70">
                          Score de référence du Défi (pts)
                        </label>
                        <input
                          type="number"
                          value={profile.targetScore}
                          onChange={(e) =>
                            updateProfile({ targetScore: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 font-mono text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                        />
                      </div>
                    </>
                  )}

                  {activeTab === 'proof' && (
                    <div className="space-y-5">
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0d1117] px-3.5 py-2.5">
                          <span className="text-xs font-semibold text-[#fafafa]">
                            Section Parcours
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={profile.showTimeline}
                            onClick={() =>
                              updateProfile({ showTimeline: !profile.showTimeline })
                            }
                            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                              profile.showTimeline
                                ? 'bg-[#f0b90b] text-[#0d1117]'
                                : 'bg-[#1e2026] text-white/70'
                            }`}
                          >
                            {profile.showTimeline ? 'Visible' : 'Masquée'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0d1117] px-3.5 py-2.5">
                          <span className="text-xs font-semibold text-[#fafafa]">
                            Section Témoignages
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={profile.showTestimonials}
                            onClick={() =>
                              updateProfile({ showTestimonials: !profile.showTestimonials })
                            }
                            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                              profile.showTestimonials
                                ? 'bg-[#f0b90b] text-[#0d1117]'
                                : 'bg-[#1e2026] text-white/70'
                            }`}
                          >
                            {profile.showTestimonials ? 'Visible' : 'Masquée'}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <p className="font-mono text-xs uppercase tracking-wider text-[#f0b90b]">
                          Parcours &amp; Formation
                        </p>
                        {timeline.map((step, idx) => (
                          <div
                            key={step.id}
                            className={`space-y-2 rounded-xl border border-white/10 bg-[#0d1117] p-3.5 transition-opacity ${
                              step.hidden ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] text-white/60">
                                Étape 0{idx + 1}
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={!step.hidden}
                                onClick={() =>
                                  updateTimelineOverride(step.id, { hidden: !step.hidden })
                                }
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                  !step.hidden
                                    ? 'bg-[#f0b90b] text-[#0d1117]'
                                    : 'bg-[#1e2026] text-white/65'
                                }`}
                              >
                                {!step.hidden ? (
                                  <>
                                    <Eye className="size-3" aria-hidden="true" />
                                    <span>Visible</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="size-3" aria-hidden="true" />
                                    <span>Masqué</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={step.period}
                                onChange={(e) =>
                                  updateTimelineOverride(step.id, { period: e.target.value })
                                }
                                placeholder={`Période 0${idx + 1}`}
                                className="rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#fafafa]"
                              />
                              <input
                                type="text"
                                value={step.organization}
                                onChange={(e) =>
                                  updateTimelineOverride(step.id, { organization: e.target.value })
                                }
                                placeholder="École / Entreprise"
                                className="rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa]"
                              />
                            </div>
                            <input
                              type="text"
                              value={step.title}
                              onChange={(e) =>
                                updateTimelineOverride(step.id, { title: e.target.value })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-sm font-medium text-[#fafafa]"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="space-y-3">
                        <p className="font-mono text-xs uppercase tracking-wider text-[#f0b90b]">
                          Témoignages (vrais clients / collègues)
                        </p>
                        {testimonials.map((item, idx) => (
                          <div
                            key={item.id}
                            className={`space-y-2 rounded-xl border border-white/10 bg-[#0d1117] p-3.5 transition-opacity ${
                              item.hidden ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-mono text-[11px] text-white/60">
                                Témoignage 0{idx + 1}
                              </p>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={!item.hidden}
                                onClick={() =>
                                  updateTestimonialOverride(item.id, { hidden: !item.hidden })
                                }
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                  !item.hidden
                                    ? 'bg-[#f0b90b] text-[#0d1117]'
                                    : 'bg-[#1e2026] text-white/65'
                                }`}
                              >
                                {!item.hidden ? (
                                  <>
                                    <Eye className="size-3" aria-hidden="true" />
                                    <span>Visible</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="size-3" aria-hidden="true" />
                                    <span>Masqué</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={item.author}
                                onChange={(e) =>
                                  updateTestimonialOverride(item.id, { author: e.target.value })
                                }
                                placeholder="Nom complet"
                                className="rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa]"
                              />
                              <input
                                type="text"
                                value={item.roleAndCompany}
                                onChange={(e) =>
                                  updateTestimonialOverride(item.id, {
                                    roleAndCompany: e.target.value,
                                  })
                                }
                                placeholder="Poste · Entreprise"
                                className="rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa]"
                              />
                            </div>
                            <textarea
                              rows={2}
                              value={item.quote}
                              onChange={(e) =>
                                updateTestimonialOverride(item.id, { quote: e.target.value })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'projects' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#f0b90b]/30 bg-[#0d1117] p-3.5">
                        <p className="text-xs leading-relaxed text-white/80">
                          Modifiez le nom, le badge sur l’image, la <strong className="text-[#fafafa]">photo</strong> ou ajoutez une <strong className="text-[#f0b90b]">vidéo Motion Design</strong> pour chaque projet.
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              addCustomProject({
                                title: 'Nouveau projet',
                                category: 'real',
                                categoryLabel: 'Projet réel',
                              });
                              notify('Nouveau projet ajouté en bas de liste.');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f0b90b] px-3 py-1.5 text-xs font-bold text-[#0d1117] hover:bg-[#FFA500]"
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                            <span>Ajouter un projet</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addCustomProject({
                                title: 'Nouveau projet Motion Design',
                                placeholderTag: 'Motion Design · Vidéo',
                                category: 'exploration',
                                categoryLabel: 'Motion Design',
                                tags: ['Motion Design', 'Vidéo', 'Animation'],
                              });
                              notify('Projet Motion Design ajouté en bas de liste.');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0b90b]/50 bg-[#1e2026] px-3 py-1.5 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36]"
                          >
                            <Film className="size-3.5" aria-hidden="true" />
                            <span>+ Projet vidéo / Motion</span>
                          </button>
                        </div>
                      </div>

                      {projects.map((p, idx) => {
                        const isCustom = isCustomProject(p.id);
                        const numLabel = idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`;
                        return (
                          <div
                            key={p.id}
                            className={`space-y-2.5 rounded-xl border border-white/10 bg-[#0d1117] p-3.5 transition-opacity ${
                              p.hidden ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-mono text-[11px] text-[#f0b90b]">
                                Projet {numLabel} · {p.categoryLabel}
                              </p>
                              <div className="flex items-center gap-1.5">
                                {isCustom && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      removeCustomProject(p.id);
                                      notify('Projet supprimé.');
                                    }}
                                    aria-label="Supprimer ce projet"
                                    title="Supprimer ce projet"
                                    className="inline-flex size-7 items-center justify-center rounded-full border border-white/10 bg-[#1e2026] text-red-400 hover:border-red-400/60 hover:bg-red-500/15"
                                  >
                                    <Trash2 className="size-3.5" aria-hidden="true" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={!p.hidden}
                                  onClick={() => updateProjectOverride(p.id, { hidden: !p.hidden })}
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                    !p.hidden
                                      ? 'bg-[#f0b90b] text-[#0d1117]'
                                      : 'bg-[#1e2026] text-white/65'
                                  }`}
                                >
                                  {!p.hidden ? (
                                    <>
                                      <Eye className="size-3" aria-hidden="true" />
                                      <span>Visible</span>
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="size-3" aria-hidden="true" />
                                      <span>Masqué</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block font-mono text-[10px] text-white/60">
                                Nom / Titre du projet
                              </label>
                              <input
                                type="text"
                                value={p.title}
                                onChange={(e) =>
                                  updateProjectOverride(p.id, { title: e.target.value })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-3 py-1.5 text-sm font-medium text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block font-mono text-[10px] text-white/60">
                                  Badge en haut de la carte
                                </label>
                                <input
                                  type="text"
                                  value={p.placeholderTag}
                                  onChange={(e) =>
                                    updateProjectOverride(p.id, { placeholderTag: e.target.value })
                                  }
                                  placeholder={`Ex : ${numLabel} · Nom du projet`}
                                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block font-mono text-[10px] text-white/60">
                                  Mention affichée (ex : Motion Design)
                                </label>
                                <input
                                  type="text"
                                  value={p.categoryLabel}
                                  onChange={(e) =>
                                    updateProjectOverride(p.id, { categoryLabel: e.target.value })
                                  }
                                  placeholder="Projet réel / Motion Design"
                                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block font-mono text-[10px] text-white/60">
                                Onglet de filtre
                              </label>
                              <select
                                value={p.category}
                                onChange={(e) =>
                                  updateProjectOverride(p.id, {
                                    category: e.target.value === 'exploration' ? 'exploration' : 'real',
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                              >
                                <option value="real">Projets réels</option>
                                <option value="exploration">Explorations &amp; Motion Design</option>
                              </select>
                            </div>

                            {/* Photo du projet */}
                            <div className="rounded-lg border border-white/10 bg-[#161b22]/60 p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <label className="font-mono text-[10px] text-[#f0b90b]">
                                  Photo / Miniature du projet
                                </label>
                                {p.image && (
                                  <button
                                    type="button"
                                    onClick={() => updateProjectOverride(p.id, { image: '' })}
                                    className="font-mono text-[10px] text-white/55 hover:text-red-300"
                                  >
                                    Retirer la photo
                                  </button>
                                )}
                              </div>
                              <div className="mt-1.5 flex items-center gap-2">
                                {p.image && (
                                  <img
                                    src={p.image}
                                    alt=""
                                    className="size-9 shrink-0 rounded-md border border-white/15 object-cover"
                                  />
                                )}
                                <input
                                  type="text"
                                  value={
                                    p.image?.startsWith('data:')
                                      ? 'Photo importée (prête pour le cloud)'
                                      : p.image ?? ''
                                  }
                                  readOnly={Boolean(p.image?.startsWith('data:'))}
                                  onChange={(e) =>
                                    updateProjectOverride(p.id, { image: e.target.value })
                                  }
                                  placeholder="URL de la photo ou cliquez Photo..."
                                  className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1e2026] px-2.5 py-1.5 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                                  <ImagePlus className="size-3.5" aria-hidden="true" />
                                  <span>
                                    {uploadingKey === `proj-img-${p.id}` ? 'Envoi...' : 'Photo'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    onChange={(e) => handleProjectImageUpload(p.id, e)}
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                            </div>

                            {/* Vidéo du projet / Motion Design */}
                            <div className="rounded-lg border border-white/10 bg-[#161b22]/60 p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <label className="font-mono text-[10px] text-[#f0b90b]">
                                  Vidéo du projet / Motion Design (optionnel)
                                </label>
                                {p.videoUrl && (
                                  <button
                                    type="button"
                                    onClick={() => updateProjectOverride(p.id, { videoUrl: '' })}
                                    className="font-mono text-[10px] text-white/55 hover:text-red-300"
                                  >
                                    Retirer la vidéo
                                  </button>
                                )}
                              </div>
                              <div className="mt-1.5 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={p.videoUrl ?? ''}
                                  onChange={(e) =>
                                    updateProjectOverride(p.id, { videoUrl: e.target.value })
                                  }
                                  placeholder="Lien YouTube, Vimeo, .mp4 ou Importer..."
                                  className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-2.5 py-1.5 font-mono text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1e2026] px-2.5 py-1.5 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                                  <Film className="size-3.5" aria-hidden="true" />
                                  <span>
                                    {uploadingKey === `proj-vid-${p.id}` ? 'Envoi...' : 'Vidéo'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="video/mp4,video/webm,video/quicktime,video/ogg"
                                    onChange={(e) => handleProjectVideoUpload(p.id, e)}
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block font-mono text-[10px] text-white/60">
                                  Client / Contexte
                                </label>
                                <input
                                  type="text"
                                  value={p.clientPlaceholder}
                                  onChange={(e) =>
                                    updateProjectOverride(p.id, {
                                      clientPlaceholder: e.target.value,
                                    })
                                  }
                                  placeholder="Client / Contexte"
                                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block font-mono text-[10px] text-white/60">
                                  Année du projet (ex : 2025)
                                </label>
                                <input
                                  type="text"
                                  value={p.yearPlaceholder}
                                  onChange={(e) =>
                                    updateProjectOverride(p.id, {
                                      yearPlaceholder: e.target.value,
                                    })
                                  }
                                  placeholder="2025"
                                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] text-white/60">
                                Lien du projet / Dépôt (https://...)
                              </label>
                              <input
                                type="text"
                                value={p.projectUrlPlaceholder}
                                onChange={(e) =>
                                  updateProjectOverride(p.id, {
                                    projectUrlPlaceholder: e.target.value,
                                  })
                                }
                                placeholder="https://..."
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] text-white/60">
                                Description courte
                              </label>
                              <textarea
                                rows={2}
                                value={p.summary}
                                onChange={(e) =>
                                  updateProjectOverride(p.id, { summary: e.target.value })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] text-white/60">
                                Tags (séparés par des virgules)
                              </label>
                              <input
                                type="text"
                                value={p.tags.join(', ')}
                                onChange={(e) =>
                                  updateProjectOverride(p.id, {
                                    tags: e.target.value
                                      .split(',')
                                      .map((t) => t.trim())
                                      .filter(Boolean),
                                  })
                                }
                                placeholder="Motion Design, React, SaaS"
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === 'showreel' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#f0b90b]/30 bg-[#0d1117] p-3.5">
                        <p className="text-xs leading-relaxed text-white/80">
                          Section dédiée à vos <strong className="text-[#f0b90b]">vidéos Motion Design</strong> et démos. Importez directement un fichier MP4/WebM ou collez un lien YouTube / Vimeo.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            addCustomShowreel();
                            notify('Nouvelle vidéo Motion Design ajoutée en bas de liste.');
                          }}
                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#f0b90b] px-3 py-1.5 text-xs font-bold text-[#0d1117] hover:bg-[#FFA500]"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          <span>Ajouter une vidéo Motion Design</span>
                        </button>
                      </div>

                      {showreels.map((reel, idx) => {
                        const isCustom = isCustomShowreel(reel.id);
                        return (
                          <div
                            key={reel.id}
                            className={`space-y-2.5 rounded-xl border border-white/10 bg-[#0d1117] p-3.5 transition-opacity ${
                              reel.hidden ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-mono text-[11px] text-[#f0b90b]">
                                Vidéo 0{idx + 1} · {reel.tag}
                              </p>
                              <div className="flex items-center gap-1.5">
                                {isCustom && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      removeCustomShowreel(reel.id);
                                      notify('Vidéo supprimée.');
                                    }}
                                    aria-label="Supprimer cette vidéo"
                                    title="Supprimer cette vidéo"
                                    className="inline-flex size-7 items-center justify-center rounded-full border border-white/10 bg-[#1e2026] text-red-400 hover:border-red-400/60 hover:bg-red-500/15"
                                  >
                                    <Trash2 className="size-3.5" aria-hidden="true" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={!reel.hidden}
                                  onClick={() =>
                                    updateShowreelOverride(reel.id, { hidden: !reel.hidden })
                                  }
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                    !reel.hidden
                                      ? 'bg-[#f0b90b] text-[#0d1117]'
                                      : 'bg-[#1e2026] text-white/65'
                                  }`}
                                >
                                  {!reel.hidden ? (
                                    <>
                                      <Eye className="size-3" aria-hidden="true" />
                                      <span>Visible</span>
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="size-3" aria-hidden="true" />
                                      <span>Masqué</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block font-mono text-[10px] text-white/60">
                                Titre de la vidéo
                              </label>
                              <input
                                type="text"
                                value={reel.title}
                                onChange={(e) =>
                                  updateShowreelOverride(reel.id, { title: e.target.value })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-3 py-1.5 text-sm font-medium text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block font-mono text-[10px] text-white/60">
                                  Tag / Style
                                </label>
                                <input
                                  type="text"
                                  value={reel.tag}
                                  onChange={(e) =>
                                    updateShowreelOverride(reel.id, { tag: e.target.value })
                                  }
                                  placeholder="Motion Design"
                                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block font-mono text-[10px] text-white/60">
                                  Durée (ex : 0:45)
                                </label>
                                <input
                                  type="text"
                                  value={reel.duration}
                                  onChange={(e) =>
                                    updateShowreelOverride(reel.id, { duration: e.target.value })
                                  }
                                  placeholder="0:45"
                                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/10 bg-[#161b22]/60 p-2.5">
                              <label className="block font-mono text-[10px] text-[#f0b90b]">
                                Fichier vidéo (.mp4/.webm) ou lien YouTube / Vimeo
                              </label>
                              <div className="mt-1.5 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={reel.videoPlaceholder}
                                  onChange={(e) =>
                                    updateShowreelOverride(reel.id, {
                                      videoPlaceholder: e.target.value,
                                    })
                                  }
                                  placeholder="https://youtube.com/... ou Importer MP4"
                                  className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-2.5 py-1.5 font-mono text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1e2026] px-2.5 py-1.5 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                                  <Film className="size-3.5" aria-hidden="true" />
                                  <span>
                                    {uploadingKey === `reel-vid-${reel.id}` ? 'Envoi...' : 'Vidéo'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="video/mp4,video/webm,video/quicktime,video/ogg"
                                    onChange={(e) => handleShowreelVideoUpload(reel.id, e)}
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/10 bg-[#161b22]/60 p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <label className="block font-mono text-[10px] text-white/65">
                                  Miniature / Image de couverture (optionnel)
                                </label>
                                {reel.posterImage && (
                                  <button
                                    type="button"
                                    onClick={() => updateShowreelOverride(reel.id, { posterImage: '' })}
                                    className="font-mono text-[10px] text-white/55 hover:text-red-300"
                                  >
                                    Retirer
                                  </button>
                                )}
                              </div>
                              <div className="mt-1.5 flex items-center gap-2">
                                {reel.posterImage && (
                                  <img
                                    src={reel.posterImage}
                                    alt=""
                                    className="size-8 shrink-0 rounded border border-white/15 object-cover"
                                  />
                                )}
                                <input
                                  type="text"
                                  value={
                                    reel.posterImage?.startsWith('data:')
                                      ? 'Miniature importée (prête pour le cloud)'
                                      : reel.posterImage ?? ''
                                  }
                                  readOnly={Boolean(reel.posterImage?.startsWith('data:'))}
                                  onChange={(e) =>
                                    updateShowreelOverride(reel.id, {
                                      posterImage: e.target.value,
                                    })
                                  }
                                  placeholder="URL miniature ou Importer image..."
                                  className="w-full rounded-lg border border-white/15 bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                                />
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1e2026] px-2.5 py-1.5 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36] whitespace-nowrap shrink-0">
                                  <ImagePlus className="size-3.5" aria-hidden="true" />
                                  <span>
                                    {uploadingKey === `reel-img-${reel.id}` ? 'Envoi...' : 'Image'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    onChange={(e) => handleShowreelPosterUpload(reel.id, e)}
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                            </div>

                            <div>
                              <label className="block font-mono text-[10px] text-white/60">
                                Description
                              </label>
                              <textarea
                                rows={2}
                                value={reel.description}
                                onChange={(e) =>
                                  updateShowreelOverride(reel.id, { description: e.target.value })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === 'inbox' && (
                    <OwnerInboxTab verifiedToken={adminToken} onLockRequest={handleLockOwner} />
                  )}
                </div>

                {/* Owner Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0d1117] px-5 py-4">
                  <button
                    type="button"
                    onClick={handleResetAllSecure}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-white/75 hover:border-[#FF0000] hover:text-[#fafafa]"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>Réinitialiser</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={publishing}
                      onClick={handlePublishToServer}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#f0b90b] px-3.5 py-2 text-xs font-bold text-[#0d1117] hover:bg-[#FFA500] disabled:opacity-60"
                    >
                      <CloudUpload className="size-3.5" aria-hidden="true" />
                      <span>{publishing ? 'Publication...' : 'Publier'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyTsConfig}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#f0b90b]/50 bg-[#1e2026] px-3 py-2 text-xs font-semibold text-[#f0b90b] hover:bg-[#2a2d36]"
                    >
                      <FileCode2 className="size-3.5" aria-hidden="true" />
                      <span>TS</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1e2026] px-3 py-2 text-xs font-semibold text-[#fafafa] hover:border-[#f0b90b]"
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadJson}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1e2026] px-3 py-2 text-xs font-semibold text-[#fafafa] hover:border-[#f0b90b]"
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      <span>Export</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
