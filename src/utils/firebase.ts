import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  doc,
  getDoc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { Trip } from '../types';

const firebaseConfig = {
  apiKey: 'AIzaSyCSMAwF3TXGfA2KDdMyIKOIGyZ4OBL-xvQ',
  authDomain: 'zoutiao-trip-split.firebaseapp.com',
  projectId: 'zoutiao-trip-split',
  storageBucket: 'zoutiao-trip-split.firebasestorage.app',
  messagingSenderId: '877558452532',
  appId: '1:877558452532:web:70df4c3e79a50749e9d561',
};

export const app = initializeApp(firebaseConfig);

// Activate Firebase App Check (reCAPTCHA Enterprise)
const recaptchaSiteKey =
  (import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY ?? '').trim() ||
  '6LeZ81IuAAAAAKf1YbSquLJpusFHudGkeOwHwPRC';
if (recaptchaSiteKey) {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

export const auth = getAuth(app);

// Enable IndexedDB offline persistence across tabs so trips work seamlessly offline
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});

let authInitPromise: Promise<string | null> | null = null;

/**
 * Silently signs in anonymously (zero login UI) so Firestore Security Rules
 * can enforce owner vs. guest view/edit permissions reliably.
 */
export function ensureAnonymousAuth(): Promise<string | null> {
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser.uid);
  }
  if (authInitPromise) return authInitPromise;

  authInitPromise = new Promise<string | null>((resolve) => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      unsub();
      if (user) {
        resolve(user.uid);
        return;
      }
      try {
        const cred = await signInAnonymously(auth);
        resolve(cred.user.uid);
      } catch (err) {
        console.warn('Silent anonymous auth failed (possibly offline):', err);
        authInitPromise = null;
        resolve(null);
      }
    });
  });

  return authInitPromise;
}

export type CloudSyncState = 'local' | 'connecting' | 'synced' | 'offline' | 'error';

/** Generates an unguessable 20-char trip ID (trp_ + 16 random chars) */
export function generateShareTripId(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `trp_${suffix}`;
}

export function buildShareUrl(tripId: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('trip', tripId);
  return url.toString();
}

export function extractTripIdFromInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const param = url.searchParams.get('trip');
      if (param && param.length >= 16) return param.trim();
    }
  } catch {
    // ignore URL parse error
  }
  const match = trimmed.match(/trp_[a-zA-Z0-9_-]{12,}/);
  if (match) return match[0];
  if (trimmed.length >= 16 && /^[a-zA-Z0-9_-]+$/.test(trimmed)) return trimmed;
  return null;
}

/** Recursively strips undefined values (Firestore rejects undefined) */
function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj !== null && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return obj;
}

/** Uploads/updates a shared trip document in Firestore (queued automatically when offline) */
export async function pushTripToCloud(trip: Trip): Promise<void> {
  if (!trip.isShared || trip.id.length < 16) return;
  const uid = await ensureAnonymousAuth();
  const payload: Trip = {
    ...trip,
    isShared: true,
    ownerUid: trip.ownerUid ?? uid ?? undefined,
    guestPermission: trip.guestPermission ?? 'view',
    updatedAt: trip.updatedAt ?? Date.now(),
  };
  const ref = doc(db, 'trips', trip.id);
  await setDoc(ref, stripUndefined(payload));
}

/** Fetches a shared trip once (uses server or local IndexedDB cache when offline) */
export async function fetchCloudTripOnce(tripId: string): Promise<Trip | null> {
  if (tripId.length < 16) return null;
  const ref = doc(db, 'trips', tripId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { ...(snap.data() as Trip), id: snap.id, isShared: true };
}

/** Subscribes to live Firestore updates + offline cache metadata for a shared trip */
export function subscribeToCloudTrip(
  tripId: string,
  onRemoteTrip: (trip: Trip) => void,
  onStateChange: (state: CloudSyncState) => void
): Unsubscribe {
  onStateChange('connecting');
  const ref = doc(db, 'trips', tripId);

  return onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snap) => {
      const fromCache = snap.metadata.fromCache;
      const hasPending = snap.metadata.hasPendingWrites;

      if (fromCache || !navigator.onLine) {
        onStateChange('offline');
      } else {
        onStateChange('synced');
      }

      if (snap.exists() && !hasPending) {
        const remote = { ...(snap.data() as Trip), id: snap.id, isShared: true };
        onRemoteTrip(remote);
      }
    },
    (err) => {
      console.error('Firestore sync error:', err);
      onStateChange(!navigator.onLine ? 'offline' : 'error');
    }
  );
}
