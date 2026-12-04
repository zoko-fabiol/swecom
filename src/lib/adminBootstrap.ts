import type { User } from 'firebase/auth';
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { isAdminRole, type AdminRole } from './permissions';

const BOOTSTRAP_DOC_PATH = ['appSettings', 'bootstrap'] as const;

export async function resolveAdminRole(
  user: User,
  options: { allowBootstrap?: boolean } = {}
): Promise<AdminRole | null> {
  // 1. Check Firebase Auth custom claims first
  try {
    const token = await user.getIdTokenResult(true);
    if (isAdminRole(token.claims.role)) {
      return token.claims.role;
    }
  } catch {
    // Fallback to Firestore role check below
  }

  if (!db) return null;

  const adminRef = doc(db, 'adminUsers', user.uid);
  const bootstrapRef = doc(db, BOOTSTRAP_DOC_PATH[0], BOOTSTRAP_DOC_PATH[1]);

  // 2. Check existing adminUsers/{uid} document
  const adminSnap = await getDoc(adminRef);
  if (adminSnap.exists()) {
    const role = adminSnap.data()?.role;
    if (isAdminRole(role)) {
      return role;
    }
  }

  // 3. If bootstrap is allowed (during login), atomically claim super_admin
  //    ONLY if no bootstrap lock document exists yet.
  if (options.allowBootstrap) {
    const claimedRole = await runTransaction(db, async (tx) => {
      const [bootSnap, currentAdminSnap] = await Promise.all([
        tx.get(bootstrapRef),
        tx.get(adminRef),
      ]);

      if (currentAdminSnap.exists() && isAdminRole(currentAdminSnap.data()?.role)) {
        return currentAdminSnap.data().role as AdminRole;
      }

      if (bootSnap.exists()) {
        return bootSnap.data()?.superAdminUid === user.uid ? 'super_admin' : null;
      }

      const email = (user.email || '').slice(0, 254);
      const displayName = (user.displayName || '').slice(0, 120);

      tx.set(bootstrapRef, {
        superAdminUid: user.uid,
        email,
        claimedAt: serverTimestamp(),
      });

      tx.set(adminRef, {
        uid: user.uid,
        email,
        displayName,
        role: 'super_admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return 'super_admin' as AdminRole;
    });

    return claimedRole;
  }

  // 4. Read-only fallback check if bootstrap doc matches this user
  const bootSnap = await getDoc(bootstrapRef);
  if (bootSnap.exists() && bootSnap.data()?.superAdminUid === user.uid) {
    return 'super_admin';
  }

  return null;
}
