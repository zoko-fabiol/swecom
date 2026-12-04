const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {onDocumentCreated}=require('firebase-functions/v2/firestore');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
initializeApp(); const db=getFirestore(); const auth=getAuth();
const REGION='europe-west1';
const ROLES=['super_admin','admin','editor','sales'];
function requireRole(request,allowed){if(!request.auth)throw new HttpsError('unauthenticated','Connexion requise.');const role=request.auth.token.role;if(!allowed.includes(role))throw new HttpsError('permission-denied','Votre rôle ne permet pas cette opération.');return role;}
exports.trackSiteEvent=onCall({region:REGION,enforceAppCheck:true},async request=>{
  if(!request.app) throw new HttpsError('failed-precondition','App Check requis.');
  const action=request.data?.action;const page=typeof request.data?.page==='string'?request.data.page.slice(0,120):'/';
  if(!page.startsWith('/')||page.startsWith('/admin'))throw new HttpsError('invalid-argument','Page invalide.');
  if(!['page_view','whatsapp_click'].includes(action))throw new HttpsError('invalid-argument','Action invalide.');
  const day=new Date().toISOString().slice(0,10);const field=action==='page_view'?'pageViews':'whatsappClicks';
  const key=page.replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,80)||'home';const pageField=`pageBreakdown.${key}`;
  const update={ [field]:FieldValue.increment(1),updatedAt:FieldValue.serverTimestamp() };if(action==='page_view') update[pageField]=FieldValue.increment(1);
  await db.collection('siteStatsDaily').doc(day).set(update,{merge:true});return {ok:true};
});
exports.aggregateLead=onDocumentCreated({document:'leads/{leadId}',region:REGION},async event=>{const day=new Date().toISOString().slice(0,10);await db.collection('siteStatsDaily').doc(day).set({leads:FieldValue.increment(1),updatedAt:FieldValue.serverTimestamp()},{merge:true});});

// Only an existing Super Admin may grant, change or revoke an administration role.
exports.setAdminRole=onCall({region:REGION},async request=>{
  requireRole(request,['super_admin']);
  const role=request.data?.role;const uid=typeof request.data?.uid==='string'?request.data.uid.trim():'';const email=typeof request.data?.email==='string'?request.data.email.trim().toLowerCase():'';
  if(role!=='none'&&!ROLES.includes(role))throw new HttpsError('invalid-argument','Rôle inconnu.');
  if(role==='super_admin'&&request.auth.uid!==uid)throw new HttpsError('failed-precondition','La création d’un autre Super Admin doit être faite par procédure de sécurité séparée.');
  let target;try{target=uid?await auth.getUser(uid):await auth.getUserByEmail(email);}catch{throw new HttpsError('not-found','Aucun utilisateur Firebase Authentication ne correspond à cette adresse ou cet UID.');}
  if(target.disabled)throw new HttpsError('failed-precondition','Ce compte Firebase Authentication est désactivé.');
  if(target.uid===request.auth.uid&&role!=='super_admin')throw new HttpsError('failed-precondition','Vous ne pouvez pas retirer votre propre rôle Super Admin.');
  const claims={...(target.customClaims||{})};delete claims.role;delete claims.admin;if(role!=='none'){claims.role=role;claims.admin=true;}await auth.setCustomUserClaims(target.uid,claims);
  const ref=db.collection('adminUsers').doc(target.uid);
  if(role==='none'){await ref.delete().catch(()=>{});}else{await ref.set({uid:target.uid,email:target.email||email,displayName:target.displayName||'',role,updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid},{merge:true});}
  await db.collection('adminAuditLogs').add({actorUid:request.auth.uid,actorEmail:request.auth.token.email||'',action:role==='none'?'revoke_role':'set_role',entity:'admin_user',entityId:target.uid,details:{email:target.email||email,role},createdAt:FieldValue.serverTimestamp()});
  return {ok:true,uid:target.uid,email:target.email||email,role};
});

exports.logAdminAction=onCall({region:REGION},async request=>{
  requireRole(request,['super_admin','admin','editor','sales']);
  const action=String(request.data?.action||'').slice(0,50);const entity=String(request.data?.entity||'').slice(0,50);const entityId=String(request.data?.entityId||'').slice(0,160);
  if(!action||!entity||!entityId)throw new HttpsError('invalid-argument','Informations de journalisation incomplètes.');
  const details=request.data?.details&&typeof request.data.details==='object'?request.data.details:{};
  if(JSON.stringify(details).length>3000)throw new HttpsError('invalid-argument','Détails de journalisation trop volumineux.');
  await db.collection('adminAuditLogs').add({actorUid:request.auth.uid,actorEmail:request.auth.token.email||'',action,entity,entityId,details,createdAt:FieldValue.serverTimestamp()});return {ok:true};
});
