import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

/**
 * Logs administrative actions directly into `adminAuditLogs` in Firestore so the
 * audit trail works immediately in real time without requiring deployed Cloud Functions.
 */
export async function logAdminAction(
  action: string,
  entity: string,
  entityId: string,
  details?: Record<string, unknown>
) {
  if (!db || !auth?.currentUser) return;
  try {
    await addDoc(collection(db, 'adminAuditLogs'), {
      actorUid: auth.currentUser.uid,
      actorEmail: (auth.currentUser.email || '').slice(0, 254),
      action: String(action || '').slice(0, 50),
      entity: String(entity || '').slice(0, 50),
      entityId: String(entityId || '').slice(0, 160),
      details: details && typeof details === 'object' ? details : {},
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Journalisation administrative indisponible :', error);
  }
}
