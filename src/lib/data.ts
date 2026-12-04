import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  addDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  increment,
} from 'firebase/firestore';
import { db } from './firebase';

function toMillis(value: any): number {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  return 0;
}

const recentTrackTimestamps: Record<string, number> = {};

function todayIsoDay(): string {
  return new Date().toISOString().slice(0, 10);
}

export const listenDoc = (path: string, cb: (v: any) => void) => {
  if (!db) {
    cb(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, path),
    (s) => cb(s.exists() ? s.data() : null),
    (err) => {
      console.debug(`Lecture ${path} indisponible`, err.code || err.message);
      cb(null);
    }
  );
};

export const listenCollection = (path: string, cb: (v: any[]) => void) => {
  if (!db) {
    cb([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, path),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      console.debug(`Collection ${path} indisponible`, err.code || err.message);
      cb([]);
    }
  );
};

export const listenPublishedCollection = (path: string, cb: (v: any[]) => void) => {
  if (!db) {
    cb([]);
    return () => {};
  }
  const firestore = db;
  let fallbackUnsub: (() => void) | null = null;
  let active = true;

  const indexedQuery = query(
    collection(firestore, path),
    where('published', '==', true),
    orderBy('updatedAt', 'desc'),
    limit(12)
  );

  const primaryUnsub = onSnapshot(
    indexedQuery,
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      if (!active) return;
      if (err.code === 'failed-precondition') {
        const simpleQuery = query(collection(firestore, path), where('published', '==', true), limit(24));
        fallbackUnsub = onSnapshot(
          simpleQuery,
          (snap) => {
            const items = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a: any, b: any) => toMillis(b.updatedAt) - toMillis(a.updatedAt))
              .slice(0, 12);
            cb(items);
          },
          () => cb([])
        );
      } else {
        cb([]);
      }
    }
  );

  return () => {
    active = false;
    primaryUnsub();
    fallbackUnsub?.();
  };
};

export const saveDoc = (path: string, data: any) => {
  if (!db) throw new Error('Firebase n’est pas configuré.');
  return setDoc(doc(db, path), data, { merge: true });
};

export const addRecord = async (path: string, data: any) => {
  if (!db) throw new Error('Firebase n’est pas configuré.');
  const res = await addDoc(collection(db, path), {
    ...data,
    createdAt: serverTimestamp(),
    status: data.status || 'new',
  });
  if (path === 'leads') {
    setDoc(
      doc(db, 'siteStatsDaily', todayIsoDay()),
      { leads: increment(1), updatedAt: serverTimestamp() },
      { merge: true }
    ).catch(() => {});
  }
  return res;
};

export const updateRecord = (path: string, id: string, data: any) => {
  if (!db) throw new Error('Firebase n’est pas configuré.');
  return updateDoc(doc(db, path, id), data);
};

export const removeRecord = (path: string, id: string) => {
  if (!db) throw new Error('Firebase n’est pas configuré.');
  return deleteDoc(doc(db, path, id));
};

export const getRecord = async (path: string) => {
  if (!db) return null;
  const s = await getDoc(doc(db, path));
  return s.exists() ? s.data() : null;
};

/**
 * Records real-time site analytics directly in Firestore (`siteStatsDaily/{YYYY-MM-DD}`).
 * Counts every page visit (`pageViews` increments on each visit even from the same device)
 * while separately tracking distinct daily browsers (`uniqueDevices`).
 */
export const trackAction = async (action: 'page_view' | 'whatsapp_click', page: string) => {
  if (!db || typeof window === 'undefined') return;
  const cleanPage = page.startsWith('/') ? page : '/';
  if (cleanPage.startsWith('/admin')) return;

  // Prevent React StrictMode double-mount from double counting within the same 1.2s window
  const now = Date.now();
  const dedupeKey = `${action}:${cleanPage}`;
  if (now - (recentTrackTimestamps[dedupeKey] || 0) < 1200) return;
  recentTrackTimestamps[dedupeKey] = now;

  const day = todayIsoDay();
  const payload: Record<string, any> = {
    updatedAt: serverTimestamp(),
  };

  if (action === 'page_view') {
    payload.pageViews = increment(1);
    try {
      const storageKey = 'swecom_unique_day';
      if (window.localStorage.getItem(storageKey) !== day) {
        window.localStorage.setItem(storageKey, day);
        payload.uniqueDevices = increment(1);
      }
    } catch {
      // Ignore storage access errors (private browsing)
    }
  } else {
    payload.whatsappClicks = increment(1);
  }

  try {
    await setDoc(doc(db, 'siteStatsDaily', day), payload, { merge: true });
  } catch (e) {
    console.debug('Tracking Firestore indisponible', e);
  }
};

export const trackPage = (page: string) => trackAction('page_view', page);
export const recentLeadsQuery = () =>
  db ? query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(100)) : null;
