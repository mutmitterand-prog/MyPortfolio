import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  testFirestoreConnection,
  isVerifiedOwnerUser,
  buildFirestoreSiteConfigPayload,
  OWNER_EMAIL,
} from '../lib/firebase';
import {
  PROFILE_CONFIG,
  PROJECTS_LIST,
  SHOWREEL_ITEMS,
  TIMELINE_ITEMS,
  TESTIMONIALS_LIST,
  SERVICES_LIST,
  EXPERTISE_DOMAINS,
  type ProjectItem,
  type ShowreelItem,
  type TimelineItem,
  type TestimonialItem,
  type ServiceItem,
  type ExpertiseDomain,
} from '../config/portfolioConfig';

import { type Locale } from '../i18n/translations';

export type HeroPortraitMode =
  | 'editorial-right'
  | 'backdrop'
  | 'cinematic-dark'
  | 'split-glass'
  | 'framed';

export interface EditableProfile {
  firstName: string;
  lastName: string;
  nickname: string;
  roleTitle: string;
  academicSubtitle: string;
  availabilityLabel: string;
  bio: string;
  portraitImage: string;
  heroPortraitMode: HeroPortraitMode;
  avatarImage: string;
  logoImage: string;
  cvUrl: string;
  email: string;
  phone: string;
  location: string;
  targetScore: number;
  githubUrl: string;
  linkedinUrl: string;
  whatsappUrl: string;
  calLink: string;
  portfolioUrl: string;
  yearsExp: string;
  deliveredCount: string;
  responseTime: string;
  showHeroKpis: boolean;
  showCvButton: boolean;
  showQrCode: boolean;
  showSocialLinks: boolean;
  showProjects: boolean;
  showShowreel: boolean;
  showServices: boolean;
  showExpertise: boolean;
  showTimeline: boolean;
  showTestimonials: boolean;
  showChallenge: boolean;
  showBooking: boolean;
  showContactPhone: boolean;
  showContactLocation: boolean;
  showContactForm: boolean;
}

export interface EditableProjectOverride {
  id: string;
  title: string;
  placeholderTag?: string;
  category?: 'real' | 'exploration';
  categoryLabel?: string;
  clientPlaceholder: string;
  yearPlaceholder: string;
  projectUrlPlaceholder: string;
  summary: string;
  fullDescription?: string;
  image?: string;
  videoUrl?: string;
  tags?: string[];
  hidden?: boolean;
}

export interface EditableShowreelOverride {
  id: string;
  title: string;
  tag?: string;
  duration?: string;
  description?: string;
  videoPlaceholder: string;
  posterImage?: string;
  hidden?: boolean;
}

export interface EditableVisibilityOverride {
  id?: string;
  index?: string;
  hidden?: boolean;
}

interface StoredCustomState {
  language: Locale;
  profile: EditableProfile;
  projectOverrides: Record<string, EditableProjectOverride>;
  customProjects: ProjectItem[];
  showreelOverrides: Record<string, EditableShowreelOverride>;
  customShowreels: ShowreelItem[];
  timelineOverrides: Record<string, TimelineItem>;
  testimonialOverrides: Record<string, TestimonialItem>;
  serviceOverrides: Record<string, EditableVisibilityOverride>;
  expertiseOverrides: Record<string, EditableVisibilityOverride>;
}

const STORAGE_KEY = 'portfolio_customizer_v1';

const DEFAULT_PROFILE: EditableProfile = {
  firstName: PROFILE_CONFIG.firstName,
  lastName: PROFILE_CONFIG.lastName,
  nickname: PROFILE_CONFIG.nickname,
  roleTitle: PROFILE_CONFIG.roleTitle,
  academicSubtitle: PROFILE_CONFIG.academicSubtitle,
  availabilityLabel: PROFILE_CONFIG.availabilityLabel,
  bio: PROFILE_CONFIG.bio,
  portraitImage: PROFILE_CONFIG.portraitImage,
  heroPortraitMode: 'editorial-right',
  avatarImage: PROFILE_CONFIG.avatarImage,
  logoImage: PROFILE_CONFIG.logoImage,
  cvUrl: PROFILE_CONFIG.cvUrlPlaceholder,
  email: PROFILE_CONFIG.email,
  phone: PROFILE_CONFIG.phone,
  location: PROFILE_CONFIG.location,
  targetScore: PROFILE_CONFIG.targetScore,
  githubUrl: PROFILE_CONFIG.socials.github.urlPlaceholder,
  linkedinUrl: PROFILE_CONFIG.socials.linkedin.urlPlaceholder,
  whatsappUrl: PROFILE_CONFIG.socials.whatsapp.urlPlaceholder,
  calLink: PROFILE_CONFIG.booking.calLinkPlaceholder,
  portfolioUrl: '',
  yearsExp: '[NB_ANNEES]+',
  deliveredCount: '[NB_PROJETS]+',
  responseTime: '[DELAI_REPONSE]',
  showHeroKpis: true,
  showCvButton: true,
  showQrCode: true,
  showSocialLinks: true,
  showProjects: true,
  showShowreel: true,
  showServices: true,
  showExpertise: true,
  showTimeline: true,
  showTestimonials: true,
  showChallenge: true,
  showBooking: true,
  showContactPhone: true,
  showContactLocation: true,
  showContactForm: true,
};

function isConfiguredUrl(val: string | undefined): boolean {
  const trimmed = (val ?? '').trim();
  if (!trimmed || trimmed.startsWith('//')) return false;
  return (
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(trimmed) ||
    /^tel:[+\d\s()-]{6,}$/i.test(trimmed) ||
    trimmed.startsWith('data:application/pdf;base64,') ||
    (trimmed.startsWith('/') && !trimmed.includes('['))
  );
}

interface PortfolioContextValue {
  language: Locale;
  setLanguage: (lang: Locale) => void;
  profile: EditableProfile;
  fullName: string;
  projects: ProjectItem[];
  showreels: ShowreelItem[];
  timeline: TimelineItem[];
  testimonials: TestimonialItem[];
  services: ServiceItem[];
  expertise: ExpertiseDomain[];
  customizerOpen: boolean;
  setCustomizerOpen: (open: boolean) => void;
  qrModalOpen: boolean;
  setQrModalOpen: (open: boolean) => void;
  resolvedPortfolioUrl: string;
  updateProfile: (patch: Partial<EditableProfile>) => void;
  updateProjectOverride: (id: string, patch: Partial<EditableProjectOverride>) => void;
  addCustomProject: (initial?: Partial<ProjectItem>) => string;
  removeCustomProject: (id: string) => void;
  isCustomProject: (id: string) => boolean;
  updateShowreelOverride: (id: string, patch: Partial<EditableShowreelOverride>) => void;
  addCustomShowreel: (initial?: Partial<ShowreelItem>) => string;
  removeCustomShowreel: (id: string) => void;
  isCustomShowreel: (id: string) => boolean;
  updateTimelineOverride: (id: string, patch: Partial<TimelineItem>) => void;
  updateTestimonialOverride: (id: string, patch: Partial<TestimonialItem>) => void;
  updateServiceOverride: (id: string, patch: Partial<EditableVisibilityOverride>) => void;
  updateExpertiseOverride: (index: string, patch: Partial<EditableVisibilityOverride>) => void;
  publishConfigToServer: (token?: string | null) => Promise<{ ok: boolean; error?: string }>;
  resetServerConfig: (token?: string | null) => Promise<{ ok: boolean; error?: string }>;
  resetAll: () => void;
  toastMessage: string | null;
  notify: (message: string) => void;
  isConfiguredUrl: (val: string | undefined) => boolean;
  firebaseUser: User | null;
  authReady: boolean;
  isOwnerAuthenticated: boolean;
  isEmbeddedIframe: boolean;
  signInOwnerWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signInOwnerWithRedirect: () => Promise<{ ok: boolean; error?: string }>;
  signOutOwner: () => Promise<void>;
}

function normalizeHeroPortraitMode(val: unknown): HeroPortraitMode {
  if (
    val === 'editorial-right' ||
    val === 'backdrop' ||
    val === 'cinematic-dark' ||
    val === 'split-glass' ||
    val === 'framed'
  ) {
    return val;
  }
  return 'editorial-right';
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredCustomState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoredCustomState>;
        const rawProfile = parsed.profile ?? ({} as Partial<EditableProfile>);
        const mergedProfile: EditableProfile = {
          ...DEFAULT_PROFILE,
          ...Object.fromEntries(
            Object.entries(rawProfile).filter(([, v]) => v !== undefined && v !== null)
          ),
          heroPortraitMode: normalizeHeroPortraitMode(rawProfile.heroPortraitMode),
        };
        return {
          language: parsed.language === 'en' ? 'en' : 'fr',
          profile: mergedProfile,
          projectOverrides: parsed.projectOverrides ?? {},
          customProjects: Array.isArray(parsed.customProjects) ? parsed.customProjects : [],
          showreelOverrides: parsed.showreelOverrides ?? {},
          customShowreels: Array.isArray(parsed.customShowreels) ? parsed.customShowreels : [],
          timelineOverrides: parsed.timelineOverrides ?? {},
          testimonialOverrides: parsed.testimonialOverrides ?? {},
          serviceOverrides: parsed.serviceOverrides ?? {},
          expertiseOverrides: parsed.expertiseOverrides ?? {},
        };
      }
    } catch {
      // ignore invalid storage
    }
    return {
      language: 'fr',
      profile: DEFAULT_PROFILE,
      projectOverrides: {},
      customProjects: [],
      showreelOverrides: {},
      customShowreels: [],
      timelineOverrides: {},
      testimonialOverrides: {},
      serviceOverrides: {},
      expertiseOverrides: {},
    };
  });

  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const isEmbeddedIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  // Test Firestore connectivity & monitor Firebase Auth owner state
  useEffect(() => {
    void testFirestoreConnection();
    getRedirectResult(auth)
      .then(async (result) => {
        if (!result?.user) return;
        if (!isVerifiedOwnerUser(result.user)) {
          const attemptedEmail = result.user.email || '';
          await signOut(auth);
          setToastMessage(
            `Accès réservé à ${OWNER_EMAIL} (compte utilisé : ${attemptedEmail || 'inconnu'}).`
          );
          return;
        }
        setCustomizerOpen(true);
        setToastMessage('Connecté avec Google · Synchronisation Cloud active.');
      })
      .catch((err) => {
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : 'ce domaine';
          setToastMessage(
            `Domaine « ${host} » non autorisé dans Firebase Auth (Console Firebase > Authentication > Paramètres > Domaines autorisés).`
          );
        }
      });

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsubscribeAuth();
  }, []);

  // Live real-time sync of site/public from Firestore, with server/static fallback if not yet published to cloud
  useEffect(() => {
    let active = true;
    let fallbackLoaded = false;

    const applyRemoteConfig = (remote: Partial<StoredCustomState> | null | undefined) => {
      if (!active || !remote) return;
      setState((prev) => ({
        language: prev.language,
        profile: remote.profile
          ? {
              ...DEFAULT_PROFILE,
              ...Object.fromEntries(
                Object.entries(remote.profile).filter(([, v]) => v !== undefined && v !== null)
              ),
              heroPortraitMode: normalizeHeroPortraitMode(remote.profile.heroPortraitMode),
            }
          : prev.profile,
        projectOverrides: remote.projectOverrides ?? prev.projectOverrides,
        customProjects: Array.isArray(remote.customProjects)
          ? remote.customProjects
          : prev.customProjects,
        showreelOverrides: remote.showreelOverrides ?? prev.showreelOverrides,
        customShowreels: Array.isArray(remote.customShowreels)
          ? remote.customShowreels
          : prev.customShowreels,
        timelineOverrides: remote.timelineOverrides ?? prev.timelineOverrides,
        testimonialOverrides: remote.testimonialOverrides ?? prev.testimonialOverrides,
        serviceOverrides: remote.serviceOverrides ?? prev.serviceOverrides,
        expertiseOverrides: remote.expertiseOverrides ?? prev.expertiseOverrides,
      }));
    };

    const readJsonSafe = async <T,>(url: string): Promise<T | null> => {
      const res = await fetch(url);
      if (!res.ok) return null;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) return null;
      return (await res.json()) as T;
    };

    const loadFallback = () => {
      if (fallbackLoaded) return;
      fallbackLoaded = true;
      readJsonSafe<{ config?: Partial<StoredCustomState> | null }>('/api/public-config')
        .then((data) => {
          if (data?.config) {
            applyRemoteConfig(data.config);
            return null;
          }
          return readJsonSafe<Partial<StoredCustomState>>('/portfolio-config.json');
        })
        .then((fallbackConfig) => {
          if (fallbackConfig) {
            applyRemoteConfig(fallbackConfig);
          }
        })
        .catch(() => {
          // Fallback gracefully to local/default config
        });
    };

    const publicDocRef = doc(db, 'site', 'public');
    const unsubscribeSnapshot = onSnapshot(
      publicDocRef,
      (snapshot) => {
        if (!active) return;
        if (snapshot.exists()) {
          applyRemoteConfig(snapshot.data() as Partial<StoredCustomState>);
        } else {
          loadFallback();
        }
      },
      () => {
        loadFallback();
      }
    );

    return () => {
      active = false;
      unsubscribeSnapshot();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.lang = state.language;
    const displayFullName =
      `${state.profile.firstName} ${state.profile.lastName}`.trim() || '[NOM_COMPLET]';
    document.title = `Portfolio — ${displayFullName} | ${state.profile.roleTitle}`;
  }, [state.language, state.profile.firstName, state.profile.lastName, state.profile.roleTitle]);

  const notify = (message: string) => {
    setToastMessage(message);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const setLanguage = (language: Locale) => {
    setState((prev) => ({
      ...prev,
      language,
    }));
  };

  const updateProfile = (patch: Partial<EditableProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const updateProjectOverride = (id: string, patch: Partial<EditableProjectOverride>) => {
    setState((prev) => {
      const customIdx = prev.customProjects.findIndex((p) => p.id === id);
      if (customIdx !== -1) {
        const nextCustom = [...prev.customProjects];
        nextCustom[customIdx] = { ...nextCustom[customIdx], ...patch };
        return { ...prev, customProjects: nextCustom };
      }
      const base = PROJECTS_LIST.find((p) => p.id === id);
      const current = prev.projectOverrides[id] ?? {
        id,
        title: base?.title ?? '',
        placeholderTag: base?.placeholderTag ?? '',
        category: base?.category ?? 'real',
        categoryLabel: base?.categoryLabel ?? 'Projet réel',
        clientPlaceholder: base?.clientPlaceholder ?? '',
        yearPlaceholder: base?.yearPlaceholder ?? '',
        projectUrlPlaceholder: base?.projectUrlPlaceholder ?? '',
        summary: base?.summary ?? '',
        fullDescription: base?.fullDescription ?? '',
        image: base?.image,
        videoUrl: base?.videoUrl,
        tags: base?.tags,
      };
      return {
        ...prev,
        projectOverrides: {
          ...prev.projectOverrides,
          [id]: { ...current, ...patch },
        },
      };
    });
  };

  const addCustomProject = (initial?: Partial<ProjectItem>) => {
    const newId = `custom-proj-${Date.now()}`;
    setState((prev) => {
      const num = PROJECTS_LIST.length + prev.customProjects.length + 1;
      const numStr = num < 10 ? `0${num}` : `${num}`;
      const newProject: ProjectItem = {
        id: newId,
        title: initial?.title || 'Nouveau projet',
        placeholderTag: initial?.placeholderTag || `${numStr} · Motion & Web`,
        category: initial?.category || 'real',
        categoryLabel: initial?.categoryLabel || 'Projet réel',
        summary:
          initial?.summary ||
          'Présentation de ce projet : objectifs, réalisation technique ou direction artistique.',
        fullDescription:
          initial?.fullDescription ||
          'Description détaillée du projet, des choix techniques et des résultats obtenus.',
        deliverables: initial?.deliverables || ['Conception & réalisation', 'Livraison en production'],
        tags: initial?.tags || ['Projet', 'Motion Design'],
        image: initial?.image || '',
        videoUrl: initial?.videoUrl || '',
        projectUrlPlaceholder: initial?.projectUrlPlaceholder || 'https://...',
        clientPlaceholder: initial?.clientPlaceholder || 'Client',
        yearPlaceholder: initial?.yearPlaceholder || String(new Date().getFullYear()),
        hidden: false,
      };
      return {
        ...prev,
        customProjects: [...prev.customProjects, newProject],
      };
    });
    return newId;
  };

  const removeCustomProject = (id: string) => {
    setState((prev) => ({
      ...prev,
      customProjects: prev.customProjects.filter((p) => p.id !== id),
    }));
  };

  const isCustomProject = (id: string) =>
    state.customProjects.some((p) => p.id === id);

  const updateShowreelOverride = (id: string, patch: Partial<EditableShowreelOverride>) => {
    setState((prev) => {
      const customIdx = prev.customShowreels.findIndex((s) => s.id === id);
      if (customIdx !== -1) {
        const nextCustom = [...prev.customShowreels];
        nextCustom[customIdx] = { ...nextCustom[customIdx], ...patch };
        return { ...prev, customShowreels: nextCustom };
      }
      const base = SHOWREEL_ITEMS.find((s) => s.id === id);
      const current = prev.showreelOverrides[id] ?? {
        id,
        title: base?.title ?? '',
        tag: base?.tag ?? 'Motion Design',
        duration: base?.duration ?? '0:45',
        description: base?.description ?? '',
        videoPlaceholder: base?.videoPlaceholder ?? '',
        posterImage: base?.posterImage ?? '',
      };
      return {
        ...prev,
        showreelOverrides: {
          ...prev.showreelOverrides,
          [id]: { ...current, ...patch },
        },
      };
    });
  };

  const addCustomShowreel = (initial?: Partial<ShowreelItem>) => {
    const newId = `custom-reel-${Date.now()}`;
    setState((prev) => {
      const newReel: ShowreelItem = {
        id: newId,
        title: initial?.title || 'Nouveau projet Motion Design',
        tag: initial?.tag || 'Motion Design',
        duration: initial?.duration || '0:45',
        description:
          initial?.description ||
          'Animation, montage et direction artistique pour présentation produit ou marque.',
        videoPlaceholder: initial?.videoPlaceholder || '',
        posterImage: initial?.posterImage || '',
        accentHex: initial?.accentHex || '#f0b90b',
        scenes: initial?.scenes || [
          '00:00 · Ouverture visuelle',
          '00:15 · Animation principale',
          '00:35 · Signature finale',
        ],
        hidden: false,
      };
      return {
        ...prev,
        customShowreels: [...prev.customShowreels, newReel],
      };
    });
    return newId;
  };

  const removeCustomShowreel = (id: string) => {
    setState((prev) => ({
      ...prev,
      customShowreels: prev.customShowreels.filter((s) => s.id !== id),
    }));
  };

  const isCustomShowreel = (id: string) =>
    state.customShowreels.some((s) => s.id === id);

  const updateTimelineOverride = (id: string, patch: Partial<TimelineItem>) => {
    setState((prev) => {
      const base = TIMELINE_ITEMS.find((t) => t.id === id);
      const current = prev.timelineOverrides[id] ?? base ?? {
        id,
        period: '',
        title: '',
        organization: '',
        summary: '',
      };
      return {
        ...prev,
        timelineOverrides: {
          ...prev.timelineOverrides,
          [id]: { ...current, ...patch },
        },
      };
    });
  };

  const updateTestimonialOverride = (id: string, patch: Partial<TestimonialItem>) => {
    setState((prev) => {
      const base = TESTIMONIALS_LIST.find((t) => t.id === id);
      const current = prev.testimonialOverrides[id] ?? base ?? {
        id,
        author: '',
        roleAndCompany: '',
        projectContext: '',
        quote: '',
      };
      return {
        ...prev,
        testimonialOverrides: {
          ...prev.testimonialOverrides,
          [id]: { ...current, ...patch },
        },
      };
    });
  };

  const updateServiceOverride = (id: string, patch: Partial<EditableVisibilityOverride>) => {
    setState((prev) => {
      const current = prev.serviceOverrides[id] ?? { id };
      return {
        ...prev,
        serviceOverrides: {
          ...prev.serviceOverrides,
          [id]: { ...current, ...patch },
        },
      };
    });
  };

  const updateExpertiseOverride = (
    index: string,
    patch: Partial<EditableVisibilityOverride>
  ) => {
    setState((prev) => {
      const current = prev.expertiseOverrides[index] ?? { index };
      return {
        ...prev,
        expertiseOverrides: {
          ...prev.expertiseOverrides,
          [index]: { ...current, ...patch },
        },
      };
    });
  };

  const isOwnerAuthenticated = isVerifiedOwnerUser(firebaseUser);

  const signInOwnerWithGoogle = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (!isVerifiedOwnerUser(credential.user)) {
        const attemptedEmail = credential.user.email || '';
        await signOut(auth);
        return {
          ok: false,
          error: `Accès réservé à ${OWNER_EMAIL} (compte utilisé : ${attemptedEmail || 'inconnu'}).`,
        };
      }
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        if (isEmbeddedIframe) {
          return {
            ok: false,
            error:
              'L’aperçu intégré bloque ou ferme la fenêtre Google. Cliquez sur « Ouvrir dans un nouvel onglet » ci-dessous puis reconnectez-vous.',
          };
        }
        return {
          ok: false,
          error:
            'Fenêtre de connexion fermée avant validation. Réessayez ou utilisez « Connexion par redirection » ci-dessous.',
        };
      }
      if (code === 'auth/popup-blocked') {
        return {
          ok: false,
          error: isEmbeddedIframe
            ? 'Popup bloquée dans l’aperçu. Ouvrez le portfolio dans un nouvel onglet ci-dessous.'
            : 'Popup bloquée par le navigateur — utilisez « Connexion par redirection » ci-dessous.',
        };
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'ce domaine';
        return {
          ok: false,
          error: `Domaine « ${host} » non autorisé dans Firebase Auth. Ajoutez-le dans Firebase Console > Authentication > Paramètres > Domaines autorisés.`,
        };
      }
      return {
        ok: false,
        error: code
          ? `Impossible de finaliser la connexion Google (${code}).`
          : 'Impossible de finaliser la connexion Google.',
      };
    }
  };

  const signInOwnerWithRedirect = async (): Promise<{ ok: boolean; error?: string }> => {
    if (isEmbeddedIframe) {
      return {
        ok: false,
        error:
          'La connexion par redirection nécessite un onglet complet. Cliquez sur « Ouvrir dans un nouvel onglet ».',
      };
    }
    try {
      await signInWithRedirect(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'ce domaine';
        return {
          ok: false,
          error: `Domaine « ${host} » non autorisé dans Firebase Auth. Ajoutez-le dans Firebase Console > Authentication > Paramètres > Domaines autorisés.`,
        };
      }
      return {
        ok: false,
        error: code
          ? `Impossible de lancer la redirection Google (${code}).`
          : 'Impossible de lancer la redirection Google.',
      };
    }
  };

  const signOutOwner = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
  };

  const publishConfigToServer = async (token?: string | null) => {
    const isGoogleOwner = isVerifiedOwnerUser(firebaseUser);
    let savedToCloud = false;
    let cloudError: string | null = null;

    if (isGoogleOwner && firebaseUser) {
      try {
        const cloudPayload = buildFirestoreSiteConfigPayload(
          {
            profile: state.profile as unknown as Record<string, unknown>,
            projectOverrides: state.projectOverrides as unknown as Record<string, unknown>,
            customProjects: state.customProjects as unknown as Record<string, unknown>[],
            showreelOverrides: state.showreelOverrides as unknown as Record<string, unknown>,
            customShowreels: state.customShowreels as unknown as Record<string, unknown>[],
            timelineOverrides: state.timelineOverrides as unknown as Record<string, unknown>,
            testimonialOverrides: state.testimonialOverrides as unknown as Record<string, unknown>,
            serviceOverrides: state.serviceOverrides as unknown as Record<string, unknown>,
            expertiseOverrides: state.expertiseOverrides as unknown as Record<string, unknown>,
          },
          firebaseUser.uid
        );
        await setDoc(doc(db, 'site', 'public'), cloudPayload);
        savedToCloud = true;
      } catch (err) {
        cloudError =
          err instanceof Error ? err.message : 'Erreur lors de la synchronisation cloud Firestore.';
      }
    }

    const bearer =
      (token && token.trim()) ||
      (isGoogleOwner && firebaseUser ? await firebaseUser.getIdToken().catch(() => '') : '');

    let savedToServer = false;
    let serverError: string | null = null;

    if (bearer) {
      try {
        const res = await fetch('/api/admin/config', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${bearer}`,
          },
          body: JSON.stringify({
            profile: state.profile,
            projectOverrides: state.projectOverrides,
            customProjects: state.customProjects,
            showreelOverrides: state.showreelOverrides,
            customShowreels: state.customShowreels,
            timelineOverrides: state.timelineOverrides,
            testimonialOverrides: state.testimonialOverrides,
            serviceOverrides: state.serviceOverrides,
            expertiseOverrides: state.expertiseOverrides,
          }),
        });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        const data = ct.includes('application/json')
          ? ((await res.json().catch(() => ({}))) as { error?: string })
          : {};
        if (res.ok && ct.includes('application/json')) {
          savedToServer = true;
        } else {
          serverError = data.error || 'Échec de publication serveur.';
        }
      } catch {
        serverError = 'Erreur réseau lors de la publication.';
      }
    }

    if (savedToCloud || savedToServer) {
      return { ok: true };
    }
    return {
      ok: false,
      error: cloudError || serverError || 'Authentification requise pour publier.',
    };
  };

  const resetServerConfig = async (token?: string | null) => {
    const isGoogleOwner = isVerifiedOwnerUser(firebaseUser);
    let resetCloud = false;
    if (isGoogleOwner) {
      try {
        await deleteDoc(doc(db, 'site', 'public'));
        resetCloud = true;
      } catch {
        // ignore and continue
      }
    }

    const bearer =
      (token && token.trim()) ||
      (isGoogleOwner && firebaseUser ? await firebaseUser.getIdToken().catch(() => '') : '');

    let resetServer = false;
    if (bearer) {
      try {
        const res = await fetch('/api/admin/config', {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${bearer}` },
        });
        if (res.ok) resetServer = true;
      } catch {
        // ignore
      }
    }

    if (resetCloud || resetServer) {
      return { ok: true };
    }
    return { ok: false, error: 'Impossible de réinitialiser le serveur.' };
  };

  const resetAll = () => {
    const fresh: StoredCustomState = {
      language: state.language,
      profile: DEFAULT_PROFILE,
      projectOverrides: {},
      customProjects: [],
      showreelOverrides: {},
      customShowreels: [],
      timelineOverrides: {},
      testimonialOverrides: {},
      serviceOverrides: {},
      expertiseOverrides: {},
    };
    setState(fresh);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    notify('Valeurs par défaut restaurées.');
  };

  const fullName = `${state.profile.firstName} ${state.profile.lastName}`.trim() || '[NOM_COMPLET]';

  const projects: ProjectItem[] = [
    ...PROJECTS_LIST.map((p) => {
      const ov = state.projectOverrides[p.id];
      return ov ? { ...p, ...ov } : p;
    }),
    ...state.customProjects,
  ];

  const showreels: ShowreelItem[] = [
    ...SHOWREEL_ITEMS.map((s) => {
      const ov = state.showreelOverrides[s.id];
      return ov ? { ...s, ...ov } : s;
    }),
    ...state.customShowreels,
  ];

  const timeline: TimelineItem[] = TIMELINE_ITEMS.map((t) => {
    const ov = state.timelineOverrides[t.id];
    return ov ? { ...t, ...ov } : t;
  });

  const testimonials: TestimonialItem[] = TESTIMONIALS_LIST.map((t) => {
    const ov = state.testimonialOverrides[t.id];
    return ov ? { ...t, ...ov } : t;
  });

  const services: ServiceItem[] = SERVICES_LIST.map((s) => {
    const ov = state.serviceOverrides[s.id];
    return ov ? { ...s, hidden: ov.hidden } : s;
  });

  const expertise: ExpertiseDomain[] = EXPERTISE_DOMAINS.map((d) => {
    const ov = state.expertiseOverrides[d.index];
    return ov ? { ...d, hidden: ov.hidden } : d;
  });

  const customPortfolioUrl = (state.profile.portfolioUrl ?? '').trim();
  const resolvedPortfolioUrl = /^https?:\/\//i.test(customPortfolioUrl)
    ? customPortfolioUrl
    : typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname === '/' ? '' : window.location.pathname}`
      : 'https://portfolio.local';

  return (
    <PortfolioContext.Provider
      value={{
        language: state.language,
        setLanguage,
        profile: state.profile,
        fullName,
        projects,
        showreels,
        timeline,
        testimonials,
        services,
        expertise,
        customizerOpen,
        setCustomizerOpen,
        qrModalOpen,
        setQrModalOpen,
        resolvedPortfolioUrl,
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
        toastMessage,
        notify,
        isConfiguredUrl,
        firebaseUser,
        authReady,
        isOwnerAuthenticated,
        isEmbeddedIframe,
        signInOwnerWithGoogle,
        signInOwnerWithRedirect,
        signOutOwner,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used within PortfolioProvider');
  }
  return ctx;
}
