import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
const [uid] = process.argv.slice(2);
if (!uid) { console.error('Usage: node set-admin.mjs FIREBASE_AUTH_UID'); process.exit(1); }
initializeApp({ credential: applicationDefault() });
const auth=getAuth();const db=getFirestore();const user=await auth.getUser(uid);
await auth.setCustomUserClaims(uid,{...(user.customClaims||{}),role:'super_admin',admin:true});
await db.collection('adminUsers').doc(uid).set({uid,email:user.email||'',displayName:user.displayName||'',role:'super_admin',createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()},{merge:true});
console.log(`Super Admin attribué à ${user.email||uid}. L’utilisateur doit se déconnecter puis se reconnecter.`);
