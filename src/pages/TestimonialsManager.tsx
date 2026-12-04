import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { logAdminAction } from '../lib/audit';
import MediaPicker from '../components/MediaPicker';

const blank = { name: '', role: 'Client SWEcom', quote: '', rating: 5, photoUrl: '', published: false, featured: false };

export default function TestimonialsManager() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      query(collection(db, 'testimonials'), orderBy('updatedAt', 'desc')),
      (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => setError(e.message)
    );
  }, []);

  const change = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const reset = () => {
    setForm(blank);
    setEditing(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setBusy(true);
    setError('');
    setOk('');
    try {
      const payload = { ...form, rating: Number(form.rating), updatedAt: serverTimestamp() };
      if (editing) {
        await updateDoc(doc(db, 'testimonials', editing), payload);
        await logAdminAction('update', 'testimonial', editing, { name: form.name });
      } else {
        const ref = await addDoc(collection(db, 'testimonials'), { ...payload, createdAt: serverTimestamp() });
        await logAdminAction('create', 'testimonial', ref.id, { name: form.name });
      }
      setOk('Témoignage enregistré.');
      reset();
    } catch (err: any) {
      setError(err.message || 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const edit = (item: any) => {
    setEditing(item.id);
    setForm({ ...blank, ...item });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggle = async (item: any) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'testimonials', item.id), { published: !item.published, updatedAt: serverTimestamp() });
      await logAdminAction(item.published ? 'unpublish' : 'publish', 'testimonial', item.id, { name: item.name });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const remove = async (item: any) => {
    if (!db || !confirm(`Supprimer le témoignage de ${item.name} ?`)) return;
    try {
      await deleteDoc(doc(db, 'testimonials', item.id));
      await logAdminAction('delete', 'testimonial', item.id, { name: item.name });
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-content">
      <div className="page-intro">
        <div>
          <h2>Témoignages clients</h2>
          <p>Gérez les avis, leur note et leur affichage sur le site.</p>
        </div>
      </div>
      {error && <div className="error-box">{error}</div>}
      {ok && <div className="success-box">{ok}</div>}
      <section className="admin-panel">
        <h3>{editing ? 'Modifier le témoignage' : 'Ajouter un témoignage'}</h3>
        <form onSubmit={save}>
          <div className="editor-grid">
            <label className="editor-field">
              Nom affiché
              <input required value={form.name} onChange={(e) => change('name', e.target.value)} />
            </label>
            <label className="editor-field">
              Fonction / description
              <input value={form.role} onChange={(e) => change('role', e.target.value)} />
            </label>
            <div className="editor-field">
              Photo (URL Cloudinary)
              <input value={form.photoUrl} onChange={(e) => change('photoUrl', e.target.value)} />
              <MediaPicker onSelect={(url) => change('photoUrl', url)} />
            </div>
            <label className="editor-field">
              Note
              <select value={form.rating} onChange={(e) => change('rating', e.target.value)}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option value={n} key={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </label>
          </div>
          {form.photoUrl && (
            <img className="editor-image-preview avatar-preview" src={form.photoUrl} alt="Aperçu du portrait" />
          )}
          <label className="editor-field">
            Avis client
            <textarea rows={4} required value={form.quote} onChange={(e) => change('quote', e.target.value)} />
          </label>
          <div className="toggle-grid">
            <label>
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => change('published', e.target.checked)}
              />{' '}
              Valider et publier
            </label>
            <label>
              <input type="checkbox" checked={form.featured} onChange={(e) => change('featured', e.target.checked)} />{' '}
              Mettre en avant
            </label>
          </div>
          <div className="button-row">
            <button type="submit" className="admin-primary" disabled={busy}>
              {busy ? 'Enregistrement…' : editing ? 'Enregistrer' : 'Ajouter le témoignage'}
            </button>
            {editing && (
              <button type="button" className="admin-secondary" onClick={reset}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </section>
      <section className="admin-panel">
        <h3>Avis enregistrés ({items.length})</h3>
        <div className="content-list">
          {items.map((item) => (
            <article className="content-list-item" key={item.id}>
              {item.photoUrl ? (
                <img src={item.photoUrl} alt="" />
              ) : (
                <div className="content-placeholder">AVIS</div>
              )}
              <div className="content-list-main">
                <b>
                  {item.name} · {'★'.repeat(Number(item.rating) || 5)}
                </b>
                <small>{item.role}</small>
                <p>{item.quote}</p>
                <span className={item.published ? 'status-published' : 'status-draft'}>
                  {item.published ? 'Publié' : 'En attente'}
                </span>
              </div>
              <div className="content-actions">
                <button type="button" onClick={() => edit(item)}>
                  Modifier
                </button>
                <button type="button" onClick={() => toggle(item)}>
                  {item.published ? 'Masquer' : 'Valider'}
                </button>
                <button type="button" className="danger-text" onClick={() => remove(item)}>
                  Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
        {items.length === 0 && <p className="empty-state">Aucun témoignage pour le moment.</p>}
      </section>
    </div>
  );
}
