import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  serverTimestamp,
  type FieldValue,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { PROFILE_CONFIG } from '../config/portfolioConfig';

export const OWNER_EMAIL = 'mutmitterand@gmail.com';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error:', serialized);
  throw new Error(serialized);
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (Firestore client offline).');
    }
  }
}

export function isVerifiedOwnerUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return Boolean(
    user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === OWNER_EMAIL.toLowerCase()
  );
}

const MAX_INLINE_IMAGE_LEN = 240_000;

function sanitizeCloudAssetValue(
  value: unknown,
  fallback = '',
  allowCompactImage = false
): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('data:')) {
    if (
      allowCompactImage &&
      trimmed.length <= MAX_INLINE_IMAGE_LEN &&
      /^data:image\/(png|jpeg|jpg|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
    ) {
      return trimmed;
    }
    return fallback;
  }
  return trimmed;
}

function removeUndefinedDeep<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => removeUndefinedDeep(item)) as T;
  }
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = removeUndefinedDeep(val);
      }
    }
    return out as T;
  }
  return obj;
}

export interface FirestoreSiteConfigPayload {
  profile: Record<string, unknown>;
  projectOverrides: Record<string, unknown>;
  customProjects: Record<string, unknown>[];
  showreelOverrides: Record<string, unknown>;
  customShowreels: Record<string, unknown>[];
  timelineOverrides: Record<string, unknown>;
  testimonialOverrides: Record<string, unknown>;
  serviceOverrides: Record<string, unknown>;
  expertiseOverrides: Record<string, unknown>;
  updatedBy: string;
  updatedAt: FieldValue;
}

export function buildFirestoreSiteConfigPayload(
  input: {
    profile: Record<string, unknown>;
    projectOverrides: Record<string, unknown>;
    customProjects: Record<string, unknown>[];
    showreelOverrides: Record<string, unknown>;
    customShowreels: Record<string, unknown>[];
    timelineOverrides: Record<string, unknown>;
    testimonialOverrides: Record<string, unknown>;
    serviceOverrides: Record<string, unknown>;
    expertiseOverrides: Record<string, unknown>;
  },
  uid: string
): FirestoreSiteConfigPayload {
  const cleanProfile = removeUndefinedDeep({
    ...input.profile,
    portraitImage: sanitizeCloudAssetValue(
      input.profile.portraitImage,
      PROFILE_CONFIG.portraitImage,
      true
    ),
    avatarImage: sanitizeCloudAssetValue(
      input.profile.avatarImage,
      PROFILE_CONFIG.avatarImage,
      true
    ),
    logoImage: sanitizeCloudAssetValue(
      input.profile.logoImage,
      PROFILE_CONFIG.logoImage,
      true
    ),
    cvUrl: sanitizeCloudAssetValue(input.profile.cvUrl, '', false),
  });

  const cleanProjectMap = (map: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const [id, entry] of Object.entries(map)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      out[id] = removeUndefinedDeep({
        ...e,
        image:
          e.image !== undefined ? sanitizeCloudAssetValue(e.image, '', true) : undefined,
        videoUrl:
          e.videoUrl !== undefined ? sanitizeCloudAssetValue(e.videoUrl, '', false) : undefined,
      });
    }
    return out;
  };

  const cleanShowreelMap = (map: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const [id, entry] of Object.entries(map)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      out[id] = removeUndefinedDeep({
        ...e,
        posterImage:
          e.posterImage !== undefined
            ? sanitizeCloudAssetValue(e.posterImage, '', true)
            : undefined,
        videoPlaceholder:
          e.videoPlaceholder !== undefined
            ? sanitizeCloudAssetValue(e.videoPlaceholder, '', false)
            : undefined,
      });
    }
    return out;
  };

  const cleanCustomProjects = input.customProjects.slice(0, 20).map((p) =>
    removeUndefinedDeep({
      ...p,
      image: sanitizeCloudAssetValue(p.image, '', true),
      videoUrl: sanitizeCloudAssetValue(p.videoUrl, '', false),
    })
  );

  const cleanCustomShowreels = input.customShowreels.slice(0, 20).map((s) =>
    removeUndefinedDeep({
      ...s,
      posterImage: sanitizeCloudAssetValue(s.posterImage, '', true),
      videoPlaceholder: sanitizeCloudAssetValue(s.videoPlaceholder, '', false),
    })
  );

  const payloadWithoutTimestamp = {
    profile: cleanProfile,
    projectOverrides: cleanProjectMap(input.projectOverrides),
    customProjects: cleanCustomProjects,
    showreelOverrides: cleanShowreelMap(input.showreelOverrides),
    customShowreels: cleanCustomShowreels,
    timelineOverrides: removeUndefinedDeep(input.timelineOverrides),
    testimonialOverrides: removeUndefinedDeep(input.testimonialOverrides),
    serviceOverrides: removeUndefinedDeep(input.serviceOverrides),
    expertiseOverrides: removeUndefinedDeep(input.expertiseOverrides),
    updatedBy: uid,
  };

  const approxBytes = new TextEncoder().encode(JSON.stringify(payloadWithoutTimestamp)).length;
  if (approxBytes > 900_000) {
    throw new Error(
      'Le volume total des photos dépasse la limite cloud (900 Ko). Utilisez des liens https://... pour certaines images.'
    );
  }

  return {
    ...payloadWithoutTimestamp,
    updatedAt: serverTimestamp(),
  };
}
