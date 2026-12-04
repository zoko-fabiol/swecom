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
import { ExternalLink } from 'lucide-react';
import { db } from '../lib/firebase';
import { logAdminAction } from '../lib/audit';
import MediaPicker from '../components/MediaPicker';

const blank = {
  title: '',
  slug: '',
  excerpt: '',
  body: '',
  coverUrl: '',
  category: 'Actualités',
  published: false,
  featured: false,
  seoTitle: '',
  seoDescription: '',
};

export default function ArticlesManager() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      query(collection(db, 'articles'), orderBy('updatedAt', 'desc')),
      (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => setError(e.message)
    );
  }, []);

  const change = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const reset = () => {
    setForm(blank);
    setEditing(null);
  };
  const edit = (item: any) => {
    setEditing(item.id);
    setForm({ ...blank, ...item });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setBusy(true);
    setError('');
    setOk('');
    try {
      const slug =
        form.slug ||
        form.title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const payload = { ...form, slug, updatedAt: serverTimestamp() };
      if (editing) {
        await updateDoc(doc(db, 'articles', editing), payload);
        await logAdminAction('update', 'article', editing, { title: form.title });
      } else {
        const ref = await addDoc(collection(db, 'articles'), { ...payload, createdAt: serverTimestamp() });
        await logAdminAction('create', 'article', ref.id, { title: form.title });
      }
      setOk('Article enregistré.');
      reset();
    } catch (err: any) {
      setError(err.message || 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (item: any) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'articles', item.id), { published: !item.published, updatedAt: serverTimestamp() });
      await logAdminAction(item.published ? 'unpublish' : 'publish', 'article', item.id, { title: item.title });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const remove = async (item: any) => {
    if (!db || !confirm(`Supprimer l’article « ${item.title} » ?`)) return;
    try {
      await deleteDoc(doc(db, 'articles', item.id));
      await logAdminAction('delete', 'article', item.id, { title: item.title });
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-content">
      <div className="page-intro">
        <div>
          <h2>Articles &amp; actualités</h2>
          <p>Rédigez, illustrez et publiez les contenus du site.</p>
        </div>
      </div>
      {error && <div className="error-box">{error}</div>}
      {ok && <div className="success-box">{ok}</div>}
      <section className="admin-panel">
        <h3>{editing ? 'Modifier l’article' : 'Créer un article'}</h3>
        <form onSubmit={save}>
          <div className="editor-grid">
            <label className="editor-field">
              Titre
              <input required value={form.title} onChange={(e) => change('title', e.target.value)} />
            </label>
            <label className="editor-field">
              Slug / URL
              <input value={form.slug} onChange={(e) => change('slug', e.target.value)} />
            </label>
            <label className="editor-field">
              Catégorie
              <input value={form.category} onChange={(e) => change('category', e.target.value)} />
            </label>
            <div className="editor-field">
              URL image de couverture
              <input
                value={form.coverUrl}
                onChange={(e) => change('coverUrl', e.target.value)}
                placeholder="URL Cloudinary"
              />
              <MediaPicker onSelect={(url) => change('coverUrl', url)} />
            </div>
            <label className="editor-field">
              Titre SEO
              <input value={form.seoTitle} onChange={(e) => change('seoTitle', e.target.value)} />
            </label>
            <label className="editor-field">
              Description SEO
              <input value={form.seoDescription} onChange={(e) => change('seoDescription', e.target.value)} />
            </label>
          </div>
          <label className="editor-field">
            Résumé
            <textarea rows={2} value={form.excerpt} onChange={(e) => change('excerpt', e.target.value)} />
          </label>
          {form.coverUrl && <img className="editor-image-preview" src={form.coverUrl} alt="Aperçu de couverture" />}
          <label className="editor-field">
            Contenu
            <textarea
              rows={9}
              required
              value={form.body}
              onChange={(e) => change('body', e.target.value)}
              placeholder="Rédigez le contenu de l’article…"
            />
          </label>
          <div className="toggle-grid">
            <label>
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => change('published', e.target.checked)}
              />{' '}
              Publier immédiatement
            </label>
            <label>
              <input type="checkbox" checked={form.featured} onChange={(e) => change('featured', e.target.checked)} />{' '}
              Mettre en avant
            </label>
          </div>
          <div className="button-row">
            <button type="submit" className="admin-primary" disabled={busy}>
              {busy ? 'Enregistrement…' : editing ? 'Enregistrer les changements' : 'Créer l’article'}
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
        <h3>Articles existants ({items.length})</h3>
        <div className="content-list">
          {items.map((item) => (
            <article className="content-list-item" key={item.id}>
              {item.coverUrl ? (
                <img src={item.coverUrl} alt="" />
              ) : (
                <div className="content-placeholder">ARTICLE</div>
              )}
              <div className="content-list-main">
                <b>{item.title}</b>
                <small>
                  {item.category || 'Sans catégorie'} · /actualites/{item.slug}
                </small>
                <p>{item.excerpt}</p>
                <span className={item.published ? 'status-published' : 'status-draft'}>
                  {item.published ? 'Publié' : 'Brouillon'}
                </span>
              </div>
              <div className="content-actions">
                <button type="button" onClick={() => edit(item)}>
                  Modifier
                </button>
                <button type="button" onClick={() => toggle(item)}>
                  {item.published ? 'Dépublier' : 'Publier'}
                </button>
                {item.published && item.slug && (
                  <a href={`/actualites/${item.slug}`} target="_blank" rel="noreferrer" className="inline-open-link">
                    Voir <ExternalLink size={11} />
                  </a>
                )}
                <button type="button" className="danger-text" onClick={() => remove(item)}>
                  Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
        {items.length === 0 && <p className="empty-state">Aucun article créé.</p>}
      </section>
    </div>
  );
}
