/// <reference types="node" />
import 'dotenv/config';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';

const OWNER_EMAIL = 'mutmitterand@gmail.com';
let FIREBASE_WEB_API_KEY = '';
try {
  const fbCfgRaw = readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
  const fbCfg = JSON.parse(fbCfgRaw) as { apiKey?: string };
  FIREBASE_WEB_API_KEY = (fbCfg.apiKey || '').trim();
} catch {
  FIREBASE_WEB_API_KEY = '';
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const PUBLIC_UPLOADS_DIR = path.resolve(PUBLIC_DIR, 'uploads');
const PUBLIC_CONFIG_FILE = path.resolve(PUBLIC_DIR, 'portfolio-config.json');
const DIST_CONFIG_FILE = path.resolve(process.cwd(), 'dist', 'portfolio-config.json');
const STORE_FILE = path.resolve(DATA_DIR, 'portfolio-store.json');

const ALLOWED_SLOTS = new Set([
  '09:00',
  '09:30',
  '10:30',
  '11:30',
  '14:00',
  '15:30',
  '16:30',
  '17:30',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

interface StoredBooking {
  id: string;
  dateKey: string;
  slot: string;
  timezone: string;
  visitorName: string;
  visitorEmail: string;
  topic: string;
  createdAt: string;
}

interface StoredMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface StoredHallEntry {
  id: string;
  name: string;
  role: string;
  score: number;
  solvedCount: number;
  durationSeconds: number;
  createdAt: string;
}

interface StoredPublicConfig {
  profile?: Record<string, unknown>;
  projectOverrides?: Record<string, Record<string, unknown>>;
  customProjects?: Record<string, unknown>[];
  showreelOverrides?: Record<string, Record<string, unknown>>;
  customShowreels?: Record<string, unknown>[];
  timelineOverrides?: Record<string, Record<string, unknown>>;
  testimonialOverrides?: Record<string, Record<string, unknown>>;
  serviceOverrides?: Record<string, Record<string, unknown>>;
  expertiseOverrides?: Record<string, Record<string, unknown>>;
  updatedAt?: string;
}

interface PortfolioStore {
  bookings: StoredBooking[];
  messages: StoredMessage[];
  hallOfFame: StoredHallEntry[];
  publicConfig: StoredPublicConfig | null;
}

const DEFAULT_STORE: PortfolioStore = {
  bookings: [],
  messages: [],
  hallOfFame: [],
  publicConfig: null,
};

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureStore(): Promise<PortfolioStore> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PortfolioStore>;
    return {
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      hallOfFame: Array.isArray(parsed.hallOfFame)
        ? parsed.hallOfFame.filter((entry) => entry.id !== 'seed-2' && entry.id !== 'seed-3')
        : [],
      publicConfig:
        parsed.publicConfig && typeof parsed.publicConfig === 'object'
          ? parsed.publicConfig
          : null,
    };
  } catch {
    await saveStoreAtomic(DEFAULT_STORE);
    return structuredClone(DEFAULT_STORE);
  }
}

async function saveStoreAtomic(data: PortfolioStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempFile, STORE_FILE);
}

async function saveBundledPublicConfig(config: StoredPublicConfig | null): Promise<void> {
  if (!config) {
    await fs.rm(PUBLIC_CONFIG_FILE, { force: true }).catch(() => undefined);
    return;
  }
  await fs.mkdir(PUBLIC_DIR, { recursive: true });
  const tempFile = `${PUBLIC_CONFIG_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(config, null, 2), 'utf8');
  await fs.rename(tempFile, PUBLIC_CONFIG_FILE);
}

async function readBundledPublicConfig(): Promise<StoredPublicConfig | null> {
  for (const candidate of [PUBLIC_CONFIG_FILE, DIST_CONFIG_FILE]) {
    try {
      const raw = await fs.readFile(candidate, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object') {
        return parsed as StoredPublicConfig;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

function mutateStore<T>(fn: (store: PortfolioStore) => Promise<T> | T): Promise<T> {
  const next = writeQueue.then(async () => {
    const store = await ensureStore();
    const result = await fn(store);
    await saveStoreAtomic(store);
    return result;
  });
  writeQueue = next.catch(() => undefined);
  return next;
}

// Per-IP sliding-window rate limiter with bounded memory cleanup
const ipHits = new Map<string, number[]>();
function rateLimit(maxHits = 12, windowMs = 10 * 60 * 1000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    if (ipHits.size > 2000) {
      for (const [k, hits] of ipHits.entries()) {
        if (!hits.some((ts) => now - ts < windowMs)) {
          ipHits.delete(k);
        }
      }
    }
    const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxHits) {
      res.status(429).json({
        error: 'Trop de requêtes, merci de patienter quelques minutes.',
      });
      return;
    }
    recent.push(now);
    ipHits.set(ip, recent);
    next();
  };
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

function cleanSafeAssetOrUrl(val: unknown, maxLen: number): string {
  const raw = cleanText(val, maxLen);
  if (!raw) return '';
  // Allow bracket placeholders like [LIEN_GITHUB]
  if (raw.startsWith('[') && raw.endsWith(']')) return raw;
  // Block dangerous schemes (javascript:, vbscript:, data:text/html, protocol-relative //)
  if (/^(javascript|vbscript):/i.test(raw) || raw.startsWith('//')) return '';
  if (raw.startsWith('data:')) {
    if (
      /^data:image\/(png|jpeg|jpg|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw) ||
      /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(raw)
    ) {
      return raw;
    }
    return '';
  }
  if (/^(https?:\/\/|mailto:|tel:)/i.test(raw) || raw.startsWith('/')) {
    return raw;
  }
  return '';
}

function isValidBookableDateKey(dateKey: string): boolean {
  if (!DATE_KEY_REGEX.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const candidate = new Date(Date.UTC(y, m - 1, d));
  if (
    candidate.getUTCFullYear() !== y ||
    candidate.getUTCMonth() !== m - 1 ||
    candidate.getUTCDate() !== d
  ) {
    return false;
  }
  const dow = candidate.getUTCDay();
  if (dow === 0 || dow === 6) return false;

  const now = new Date();
  const minAllowed = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1);
  const maxAllowed = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 185);
  const ts = candidate.getTime();
  return ts >= minAllowed && ts <= maxAllowed;
}

function sanitizePublicConfigPayload(raw: unknown): StoredPublicConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const body = raw as Record<string, unknown>;
  const out: StoredPublicConfig = {
    updatedAt: new Date().toISOString(),
  };

  if (body.profile && typeof body.profile === 'object') {
    const p = body.profile as Record<string, unknown>;
    const urlFields = new Set(['githubUrl', 'linkedinUrl', 'whatsappUrl', 'calLink', 'portfolioUrl']);
    const assetFields = new Set(['portraitImage', 'avatarImage', 'logoImage', 'cvUrl']);
    const textFields = new Set([
      'firstName',
      'lastName',
      'nickname',
      'roleTitle',
      'academicSubtitle',
      'availabilityLabel',
      'bio',
      'email',
      'phone',
      'location',
      'yearsExp',
      'deliveredCount',
      'responseTime',
    ]);
    const booleanFields = new Set([
      'showHeroKpis',
      'showCvButton',
      'showQrCode',
      'showSocialLinks',
      'showProjects',
      'showShowreel',
      'showServices',
      'showExpertise',
      'showTimeline',
      'showTestimonials',
      'showChallenge',
      'showBooking',
      'showContactPhone',
      'showContactLocation',
      'showContactForm',
    ]);
    const cleanProfile: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(p)) {
      if (textFields.has(key)) {
        cleanProfile[key] = cleanText(val, key === 'bio' ? 800 : 180);
      } else if (urlFields.has(key)) {
        cleanProfile[key] = cleanSafeAssetOrUrl(val, 400);
      } else if (assetFields.has(key)) {
        cleanProfile[key] = cleanSafeAssetOrUrl(val, 1_400_000);
      } else if (
        key === 'heroPortraitMode' &&
        (val === 'editorial-right' ||
          val === 'backdrop' ||
          val === 'cinematic-dark' ||
          val === 'split-glass' ||
          val === 'framed')
      ) {
        cleanProfile[key] = val;
      } else if (key === 'targetScore' && typeof val === 'number' && Number.isFinite(val)) {
        cleanProfile[key] = Math.max(0, Math.min(10000, Math.round(val)));
      } else if (booleanFields.has(key) && typeof val === 'boolean') {
        cleanProfile[key] = val;
      }
    }
    out.profile = cleanProfile;
  }

  const sanitizeStringList = (val: unknown, maxItems: number, maxItemLen: number): string[] | undefined => {
    if (!Array.isArray(val)) return undefined;
    return val
      .map((item) => cleanText(item, maxItemLen))
      .filter(Boolean)
      .slice(0, maxItems);
  };

  const sanitizeProjectFields = (entry: Record<string, unknown>, includeId = true): Record<string, unknown> => {
    const cleanEntry: Record<string, unknown> = {};
    const textKeys = new Set([
      ...(includeId ? ['id'] : []),
      'title',
      'placeholderTag',
      'categoryLabel',
      'clientPlaceholder',
      'yearPlaceholder',
      'summary',
      'fullDescription',
    ]);
    const urlKeys = new Set(['projectUrlPlaceholder', 'videoUrl']);
    const assetKeys = new Set(['image']);

    for (const [k, val] of Object.entries(entry)) {
      if (val === undefined) continue;
      if (k === 'hidden' && typeof val === 'boolean') {
        cleanEntry.hidden = val;
      } else if (k === 'category' && (val === 'real' || val === 'exploration')) {
        cleanEntry.category = val;
      } else if (k === 'tags' || k === 'deliverables') {
        const list = sanitizeStringList(val, 12, 120);
        if (list) cleanEntry[k] = list;
      } else if (urlKeys.has(k)) {
        cleanEntry[k] = cleanSafeAssetOrUrl(val, 800);
      } else if (assetKeys.has(k)) {
        cleanEntry[k] = cleanSafeAssetOrUrl(val, 1_400_000);
      } else if (textKeys.has(k)) {
        cleanEntry[k] = cleanText(val, k === 'summary' || k === 'fullDescription' ? 1200 : 180);
      }
    }
    return cleanEntry;
  };

  const sanitizeShowreelFields = (entry: Record<string, unknown>, includeId = true): Record<string, unknown> => {
    const cleanEntry: Record<string, unknown> = {};
    const textKeys = new Set([
      ...(includeId ? ['id'] : []),
      'title',
      'tag',
      'duration',
      'description',
      'accentHex',
    ]);
    for (const [k, val] of Object.entries(entry)) {
      if (val === undefined) continue;
      if (k === 'hidden' && typeof val === 'boolean') {
        cleanEntry.hidden = val;
      } else if (k === 'scenes') {
        const list = sanitizeStringList(val, 8, 160);
        if (list) cleanEntry.scenes = list;
      } else if (k === 'videoPlaceholder') {
        cleanEntry.videoPlaceholder = cleanSafeAssetOrUrl(val, 800);
      } else if (k === 'posterImage') {
        cleanEntry.posterImage = cleanSafeAssetOrUrl(val, 1_400_000);
      } else if (textKeys.has(k)) {
        cleanEntry[k] = cleanText(val, k === 'description' ? 600 : 180);
      }
    }
    return cleanEntry;
  };

  const sanitizeNestedMap = (
    input: unknown,
    allowedKeys: string[],
    urlKey?: string
  ): Record<string, Record<string, unknown>> | undefined => {
    if (!input || typeof input !== 'object') return undefined;
    const result: Record<string, Record<string, unknown>> = {};
    let count = 0;
    for (const [id, entry] of Object.entries(input as Record<string, unknown>)) {
      if (count >= 25) break;
      const safeId = cleanText(id, 60);
      if (!safeId || !entry || typeof entry !== 'object') continue;
      const cleanEntry: Record<string, unknown> = {};
      for (const k of allowedKeys) {
        const val = (entry as Record<string, unknown>)[k];
        if (val === undefined) continue;
        if (k === 'hidden') {
          if (typeof val === 'boolean') cleanEntry[k] = val;
          continue;
        }
        cleanEntry[k] =
          k === urlKey
            ? cleanSafeAssetOrUrl(val, 400)
            : cleanText(val, k === 'summary' || k === 'quote' ? 600 : 180);
      }
      result[safeId] = cleanEntry;
      count++;
    }
    return result;
  };

  if (body.projectOverrides && typeof body.projectOverrides === 'object') {
    const result: Record<string, Record<string, unknown>> = {};
    let count = 0;
    for (const [id, entry] of Object.entries(body.projectOverrides as Record<string, unknown>)) {
      if (count >= 25) break;
      const safeId = cleanText(id, 60);
      if (!safeId || !entry || typeof entry !== 'object') continue;
      result[safeId] = sanitizeProjectFields(entry as Record<string, unknown>);
      count++;
    }
    out.projectOverrides = result;
  }

  if (Array.isArray(body.customProjects)) {
    out.customProjects = body.customProjects
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .slice(0, 20)
      .map((item) => sanitizeProjectFields(item, true))
      .filter((item) => typeof item.id === 'string' && item.id.length > 0);
  }

  if (body.showreelOverrides && typeof body.showreelOverrides === 'object') {
    const result: Record<string, Record<string, unknown>> = {};
    let count = 0;
    for (const [id, entry] of Object.entries(body.showreelOverrides as Record<string, unknown>)) {
      if (count >= 25) break;
      const safeId = cleanText(id, 60);
      if (!safeId || !entry || typeof entry !== 'object') continue;
      result[safeId] = sanitizeShowreelFields(entry as Record<string, unknown>);
      count++;
    }
    out.showreelOverrides = result;
  }

  if (Array.isArray(body.customShowreels)) {
    out.customShowreels = body.customShowreels
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .slice(0, 20)
      .map((item) => sanitizeShowreelFields(item, true))
      .filter((item) => typeof item.id === 'string' && item.id.length > 0);
  }

  out.timelineOverrides = sanitizeNestedMap(body.timelineOverrides, [
    'id',
    'period',
    'title',
    'organization',
    'summary',
    'hidden',
  ]);
  out.testimonialOverrides = sanitizeNestedMap(body.testimonialOverrides, [
    'id',
    'author',
    'roleAndCompany',
    'projectContext',
    'quote',
    'hidden',
  ]);
  out.serviceOverrides = sanitizeNestedMap(body.serviceOverrides, ['id', 'hidden']);
  out.expertiseOverrides = sanitizeNestedMap(body.expertiseOverrides, ['index', 'hidden']);

  return out;
}

async function dispatchEmailNotification(params: {
  subject: string;
  text: string;
  replyTo: string;
}): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const toEmail = (process.env.CONTACT_TO_EMAIL || '').trim();
  if (!apiKey || !toEmail || apiKey.startsWith('MY_') || !EMAIL_REGEX.test(toEmail)) {
    return false;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Portfolio Notification <onboarding@resend.dev>',
        to: [toEmail],
        reply_to: params.replyTo,
        subject: params.subject,
        text: params.text,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function sortLeaderboard(entries: StoredHallEntry[]): StoredHallEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.durationSeconds - b.durationSeconds;
    })
    .slice(0, 12);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const defaultJsonParser = express.json({ limit: '32kb' });
  const adminConfigJsonParser = express.json({ limit: '10mb' });

  await fs.mkdir(PUBLIC_UPLOADS_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, { maxAge: '7d' }));
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (req.path === '/api/admin/upload') {
      next();
      return;
    }
    if (req.path === '/api/admin/config') {
      adminConfigJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    const hasResend = Boolean(
      (process.env.RESEND_API_KEY || '').trim() &&
        !(process.env.RESEND_API_KEY || '').trim().startsWith('MY_')
    );
    const hasToEmail = EMAIL_REGEX.test((process.env.CONTACT_TO_EMAIL || '').trim());
    const hasAdminToken = Boolean((process.env.ADMIN_INBOX_TOKEN || '').trim());
    res.json({
      ok: true,
      emailDeliveryConfigured: hasResend && hasToEmail,
      inboxTokenConfigured: hasAdminToken,
    });
  });

  // Public read-only published portfolio overrides (zero secrets/PII)
  app.get('/api/public-config', async (_req, res) => {
    try {
      const store = await ensureStore();
      const config = store.publicConfig ?? (await readBundledPublicConfig());
      res.json({ config });
    } catch {
      res.status(500).json({ error: 'Impossible de charger la configuration.' });
    }
  });

  // Public booking availability (no PII exposed)
  app.get('/api/bookings', async (_req, res) => {
    try {
      const store = await ensureStore();
      res.json({
        bookedSlots: store.bookings.map((b) => ({
          dateKey: b.dateKey,
          slot: b.slot,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Impossible de charger les disponibilités.' });
    }
  });

  app.post('/api/bookings', rateLimit(10, 10 * 60 * 1000), async (req, res) => {
    const dateKey = cleanText(req.body?.dateKey, 16);
    const slot = cleanText(req.body?.slot, 8);
    const timezone = cleanText(req.body?.timezone, 64) || 'UTC';
    const visitorName = cleanText(req.body?.visitorName, 80);
    const visitorEmail = cleanText(req.body?.visitorEmail, 120);
    const topic = cleanText(req.body?.topic, 240);

    if (!isValidBookableDateKey(dateKey) || !ALLOWED_SLOTS.has(slot)) {
      res.status(400).json({ error: 'Date ou créneau horaire invalide.' });
      return;
    }
    if (visitorName.length < 2 || !EMAIL_REGEX.test(visitorEmail)) {
      res.status(400).json({ error: 'Veuillez renseigner un nom et une adresse email valides.' });
      return;
    }

    try {
      const result = await mutateStore((store) => {
        if (store.bookings.length >= 500) {
          return { limitReached: true as const };
        }
        const conflict = store.bookings.some(
          (b) => b.dateKey === dateKey && b.slot === slot
        );
        if (conflict) {
          return { conflict: true as const };
        }
        const entry: StoredBooking = {
          id: crypto.randomUUID(),
          dateKey,
          slot,
          timezone,
          visitorName,
          visitorEmail,
          topic,
          createdAt: new Date().toISOString(),
        };
        store.bookings.push(entry);
        return { conflict: false as const, limitReached: false as const, entry };
      });

      if ('limitReached' in result && result.limitReached) {
        res.status(429).json({
          error: 'Le calendrier a atteint sa capacité maximale temporaire.',
        });
        return;
      }

      if ('conflict' in result && result.conflict) {
        res.status(409).json({
          error: 'Ce créneau vient déjà d’être réservé. Choisissez un autre horaire.',
        });
        return;
      }

      const deliveredViaEmail = await dispatchEmailNotification({
        subject: `Nouveau rendez-vous · ${dateKey} à ${slot} (${visitorName})`,
        replyTo: visitorEmail,
        text: [
          'Nouvelle réservation depuis le portfolio :',
          `Nom : ${visitorName}`,
          `Email : ${visitorEmail}`,
          `Date : ${dateKey}`,
          `Heure : ${slot} (${timezone})`,
          `Sujet : ${topic || 'Non précisé'}`,
        ].join('\n'),
      });

      res.status(201).json({
        saved: true,
        deliveredViaEmail,
        bookedSlot: { dateKey, slot },
      });
    } catch {
      res.status(500).json({ error: 'Erreur lors de l’enregistrement du rendez-vous.' });
    }
  });

  app.post('/api/contact', rateLimit(10, 10 * 60 * 1000), async (req, res) => {
    const name = cleanText(req.body?.name, 80);
    const email = cleanText(req.body?.email, 120);
    const subject = cleanText(req.body?.subject, 120);
    const message = cleanText(req.body?.message, 2000);

    if (name.length < 2 || !EMAIL_REGEX.test(email) || message.length < 5) {
      res.status(400).json({
        error: 'Veuillez saisir un nom, un email valide et un message d’au moins 5 caractères.',
      });
      return;
    }

    try {
      const savedMessage = await mutateStore((store) => {
        const entry: StoredMessage = {
          id: crypto.randomUUID(),
          name,
          email,
          subject: subject || 'Prise de contact portfolio',
          message,
          createdAt: new Date().toISOString(),
        };
        store.messages.unshift(entry);
        if (store.messages.length > 200) {
          store.messages = store.messages.slice(0, 200);
        }
        return entry;
      });

      const deliveredViaEmail = await dispatchEmailNotification({
        subject: `[Portfolio] ${savedMessage.subject} — ${name}`,
        replyTo: email,
        text: [
          `De : ${name} <${email}>`,
          `Sujet : ${savedMessage.subject}`,
          '',
          message,
        ].join('\n'),
      });

      res.status(201).json({
        saved: true,
        deliveredViaEmail,
        id: savedMessage.id,
      });
    } catch {
      res.status(500).json({ error: 'Erreur lors de l’envoi du message.' });
    }
  });

  // Public Challenge Hall of Fame
  app.get('/api/hall-of-fame', async (_req, res) => {
    try {
      const store = await ensureStore();
      res.json({ entries: sortLeaderboard(store.hallOfFame) });
    } catch {
      res.status(500).json({ error: 'Impossible de charger le classement.' });
    }
  });

  app.post('/api/hall-of-fame', rateLimit(15, 10 * 60 * 1000), async (req, res) => {
    const name = cleanText(req.body?.name, 40);
    const scoreRaw = Number(req.body?.score);
    const solvedRaw = Number(req.body?.solvedCount);
    const durationRaw = Number(req.body?.durationSeconds);

    if (
      name.length < 2 ||
      !Number.isInteger(scoreRaw) ||
      scoreRaw < 100 ||
      scoreRaw > 1080 ||
      !Number.isInteger(solvedRaw) ||
      solvedRaw < 1 ||
      solvedRaw > 6 ||
      !Number.isInteger(durationRaw) ||
      durationRaw < 1
    ) {
      res.status(400).json({ error: 'Données de score invalides.' });
      return;
    }

    try {
      const entries = await mutateStore((store) => {
        const entry: StoredHallEntry = {
          id: crypto.randomUUID(),
          name,
          role: `${solvedRaw}/6 bugs · ${Math.floor(durationRaw / 60)}m${(durationRaw % 60)
            .toString()
            .padStart(2, '0')}s`,
          score: scoreRaw,
          solvedCount: solvedRaw,
          durationSeconds: Math.min(durationRaw, 86400),
          createdAt: new Date().toISOString(),
        };
        store.hallOfFame.push(entry);
        store.hallOfFame = sortLeaderboard(store.hallOfFame);
        return store.hallOfFame;
      });

      res.status(201).json({ entries });
    } catch {
      res.status(500).json({ error: 'Erreur lors de l’enregistrement du score.' });
    }
  });

  // Protected owner helpers & routes (reading/managing private messages, bookings & published config)
  const inboxAuthFailures = new Map<string, number[]>();

  async function verifyFirebaseOwnerIdToken(idToken: string): Promise<boolean> {
    if (!FIREBASE_WEB_API_KEY || idToken.split('.').length !== 3) return false;
    try {
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!lookupRes.ok) return false;
      const data = (await lookupRes.json()) as {
        users?: Array<{ email?: string; emailVerified?: boolean }>;
      };
      const user = data.users?.[0];
      return Boolean(
        user?.emailVerified === true &&
          user.email &&
          user.email.toLowerCase() === OWNER_EMAIL
      );
    } catch {
      return false;
    }
  }

  async function verifyAdminInboxToken(req: Request, res: Response): Promise<boolean> {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const failWindowMs = 10 * 60 * 1000;
    if (inboxAuthFailures.size > 1000) {
      for (const [k, fails] of inboxAuthFailures.entries()) {
        if (!fails.some((ts) => now - ts < failWindowMs)) {
          inboxAuthFailures.delete(k);
        }
      }
    }
    const recentFailures = (inboxAuthFailures.get(ip) ?? []).filter(
      (ts) => now - ts < failWindowMs
    );

    if (recentFailures.length >= 15) {
      res.status(429).json({
        error: 'Trop de tentatives invalides. Patientez quelques minutes avant de réessayer.',
      });
      return false;
    }

    const authHeader = req.headers.authorization || '';
    const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (provided && (await verifyFirebaseOwnerIdToken(provided))) {
      inboxAuthFailures.delete(ip);
      return true;
    }

    const configuredToken = (process.env.ADMIN_INBOX_TOKEN || '').trim();
    if (!configuredToken) {
      if (provided) {
        recentFailures.push(now);
        inboxAuthFailures.set(ip, recentFailures);
        res.status(401).json({ error: 'Accès non autorisé.' });
        return false;
      }
      res.status(503).json({
        error: 'Connectez-vous avec Google ou configurez ADMIN_INBOX_TOKEN.',
      });
      return false;
    }

    const expectedBuf = Buffer.from(configuredToken, 'utf8');
    const providedBuf = Buffer.from(provided, 'utf8');

    if (
      expectedBuf.length === 0 ||
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      recentFailures.push(now);
      inboxAuthFailures.set(ip, recentFailures);
      res.status(401).json({ error: 'Accès non autorisé.' });
      return false;
    }

    inboxAuthFailures.delete(ip);
    return true;
  }

  app.post('/api/admin/verify', async (req, res) => {
    if (!(await verifyAdminInboxToken(req, res))) return;
    res.json({ ok: true });
  });

  const ALLOWED_UPLOAD_MIMES: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/ogg': '.ogv',
    'video/quicktime': '.mov',
  };

  app.post(
    '/api/admin/upload',
    express.raw({ type: ['image/*', 'video/*'], limit: '50mb' }),
    async (req, res) => {
      if (!(await verifyAdminInboxToken(req, res))) return;
      const rawMime = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const ext = ALLOWED_UPLOAD_MIMES[rawMime];
      if (!ext) {
        res.status(400).json({
          error: 'Format non supporté. Formats autorisés : JPG, PNG, WEBP, GIF, MP4, WEBM, MOV.',
        });
        return;
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Fichier vide ou invalide.' });
        return;
      }
      try {
        await fs.mkdir(PUBLIC_UPLOADS_DIR, { recursive: true });
        const filename = `${crypto.randomUUID()}${ext}`;
        const dest = path.resolve(PUBLIC_UPLOADS_DIR, filename);
        await fs.writeFile(dest, req.body);
        res.status(201).json({ url: `/uploads/${filename}`, size: req.body.length, mime: rawMime });
      } catch {
        res.status(500).json({ error: 'Impossible d’enregistrer le média sur le serveur.' });
      }
    }
  );

  app.put('/api/admin/config', async (req, res) => {
    if (!(await verifyAdminInboxToken(req, res))) return;
    const sanitized = sanitizePublicConfigPayload(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Données de configuration invalides.' });
      return;
    }
    try {
      await mutateStore((store) => {
        store.publicConfig = sanitized;
      });
      await saveBundledPublicConfig(sanitized);
      res.json({ saved: true, config: sanitized });
    } catch {
      res.status(500).json({ error: 'Impossible de publier la configuration.' });
    }
  });

  app.delete('/api/admin/config', async (req, res) => {
    if (!(await verifyAdminInboxToken(req, res))) return;
    try {
      await mutateStore((store) => {
        store.publicConfig = null;
      });
      await saveBundledPublicConfig(null);
      res.json({ reset: true });
    } catch {
      res.status(500).json({ error: 'Impossible de réinitialiser la configuration serveur.' });
    }
  });

  app.get('/api/inbox', async (req, res) => {
    if (!(await verifyAdminInboxToken(req, res))) return;
    try {
      const store = await ensureStore();
      res.json({
        messages: store.messages,
        bookings: store.bookings,
      });
    } catch {
      res.status(500).json({ error: 'Impossible de charger la boîte de réception.' });
    }
  });

  app.delete('/api/inbox/messages/:id', async (req, res) => {
    if (!(await verifyAdminInboxToken(req, res))) return;
    const id = cleanText(req.params.id, 64);
    if (!id) {
      res.status(400).json({ error: 'Identifiant invalide.' });
      return;
    }
    try {
      const removed = await mutateStore((store) => {
        const before = store.messages.length;
        store.messages = store.messages.filter((m) => m.id !== id);
        return store.messages.length < before;
      });
      if (!removed) {
        res.status(404).json({ error: 'Message introuvable.' });
        return;
      }
      res.json({ deleted: true, id });
    } catch {
      res.status(500).json({ error: 'Impossible de supprimer le message.' });
    }
  });

  app.delete('/api/inbox/bookings/:id', async (req, res) => {
    if (!(await verifyAdminInboxToken(req, res))) return;
    const id = cleanText(req.params.id, 64);
    if (!id) {
      res.status(400).json({ error: 'Identifiant invalide.' });
      return;
    }
    try {
      const removed = await mutateStore((store) => {
        const before = store.bookings.length;
        store.bookings = store.bookings.filter((b) => b.id !== id);
        return store.bookings.length < before;
      });
      if (!removed) {
        res.status(404).json({ error: 'Rendez-vous introuvable.' });
        return;
      }
      res.json({ deleted: true, id });
    } catch {
      res.status(500).json({ error: 'Impossible de supprimer ce rendez-vous.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const publicDir = path.resolve(process.cwd(), 'public');
    app.use(express.static(distDir));
    app.use(express.static(publicDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
