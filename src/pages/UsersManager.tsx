import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../lib/firebase';
import { useAuth } from '../components/AuthProvider';
import { ROLE_LABELS, type AdminRole } from '../lib/permissions';

export default function UsersManager() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      query(collection(db, 'adminUsers'), orderBy('email')),
      (s) => setItems(s.docs.map((d) => ({ uid: d.id, ...d.data() }))),
      (e) => setError(e.message)
    );
  }, []);

  const formatRoleError = (e: any, fallback: string) => {
    const code = String(e?.code || '');
    const msg = String(e?.message || '');
    if (code.includes('unavailable') || code.includes('not-found') || msg.toLowerCase().includes('fetch')) {
      return 'La Cloud Function setAdminRole n’est pas encore déployée sur ce projet Firebase. Déployez les Cloud Functions ou utilisez node functions/set-admin.mjs.';
    }
    return msg || fallback;
  };

  const assign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!functions) return;
    setBusy(true);
    setError('');
    setOk('');
    try {
      const call = httpsCallable(functions, 'setAdminRole');
      await call({ email: email.trim().toLowerCase(), role });
      setOk(`Rôle « ${ROLE_LABELS[role]} » attribué à ${email}. L’utilisateur doit se reconnecter.`);
      setEmail('');
    } catch (e: any) {
      setError(formatRoleError(e, 'Attribution impossible.'));
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (item: any, newRole: AdminRole) => {
    if (!functions) return;
    if (item.uid === user?.uid) {
      setError('Vous ne pouvez pas modifier votre propre rôle depuis cette session.');
      return;
    }
    try {
      const call = httpsCallable(functions, 'setAdminRole');
      await call({ uid: item.uid, role: newRole });
      setOk(`Rôle mis à jour pour ${item.email}.`);
    } catch (e: any) {
      setError(formatRoleError(e, 'Modification impossible.'));
    }
  };

  const remove = async (item: any) => {
    if (!functions || !confirm(`Révoquer les accès de ${item.email} ?`)) return;
    if (item.uid === user?.uid) {
      setError('Vous ne pouvez pas révoquer votre propre compte.');
      return;
    }
    try {
      const call = httpsCallable(functions, 'setAdminRole');
      await call({ uid: item.uid, role: 'none' });
      setOk(`Accès administrateur révoqués pour ${item.email}.`);
    } catch (e: any) {
      setError(formatRoleError(e, 'Révocation impossible.'));
    }
  };
 return <div className="admin-content"><div className="page-intro"><div><h2>Utilisateurs & rôles</h2><p>Réservé au Super Administrateur. Attribuez uniquement les accès nécessaires.</p></div></div>{error&&<div className="error-box">{error}</div>}{ok&&<div className="success-box">{ok}</div>}
 <section className="admin-panel"><h3>Ajouter un administrateur</h3><p className="panel-description">L’utilisateur doit déjà exister dans Firebase Authentication. Son compte est retrouvé par son adresse e-mail.</p><form onSubmit={assign}><div className="editor-grid"><label className="editor-field">Adresse e-mail du compte<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="collaborateur@swecom.cm"/></label><label className="editor-field">Rôle<select value={role} onChange={e=>setRole(e.target.value as AdminRole)}>{Object.entries(ROLE_LABELS).filter(([k])=>k!=='super_admin').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div><button className="admin-primary" disabled={busy}>{busy?'Attribution…':'Attribuer le rôle'}</button></form></section>
 <section className="admin-panel"><h3>Comptes autorisés ({items.length})</h3><div className="table-wrap"><table className="admin-table"><thead><tr><th>Utilisateur</th><th>Rôle</th><th>Modifier le rôle</th><th>Action</th></tr></thead><tbody>{items.map(item=><tr key={item.uid}><td><b>{item.email||item.uid}</b><small>{item.displayName||item.uid}</small></td><td>{ROLE_LABELS[item.role as AdminRole]||item.role}</td><td><select value={item.role} disabled={item.uid===user?.uid||item.role==='super_admin'} onChange={e=>changeRole(item,e.target.value as AdminRole)}>{Object.entries(ROLE_LABELS).filter(([k])=>k!=='super_admin').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></td><td><button className="danger-text" disabled={item.uid===user?.uid||item.role==='super_admin'} onClick={()=>remove(item)}>Révoquer</button></td></tr>)}</tbody></table></div>{items.length===0&&<p className="empty-state">Aucun compte administrateur répertorié. Le Super Admin initial doit être créé avec le script de bootstrap.</p>}</section>
 <section className="admin-panel"><h3>Permissions par rôle</h3><div className="role-grid">{Object.entries(ROLE_LABELS).map(([key,label])=><div key={key}><b>{label}</b><small>{({super_admin:'Tous les droits, y compris la gestion des rôles.',admin:'Contenu, offres, prospects, médias, articles et témoignages.',editor:'Textes, médias, articles et témoignages.',sales:'Consultation et traitement des prospects.'} as Record<string,string>)[key]}</small></div>)}</div></section></div>;
}
