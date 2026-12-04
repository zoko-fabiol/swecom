import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { listenDoc, saveDoc } from '../lib/data';
import { defaultContent } from '../lib/defaults';
import { logAdminAction } from '../lib/audit';
import MediaPicker from '../components/MediaPicker';

type FieldDef = { key: string; label: string; placeholder?: string; area?: boolean };

function ListEditor({
  title,
  items,
  fields,
  blankItem,
  addLabel,
  onChange,
}: {
  title: string;
  items: any[];
  fields: FieldDef[];
  blankItem: Record<string, any>;
  addLabel: string;
  onChange: (next: any[]) => void;
}) {
  const list = Array.isArray(items) ? items : [];
  const updateItem = (idx: number, key: string, val: string) => {
    const next = list.map((item, i) => (i === idx ? { ...item, [key]: val } : item));
    onChange(next);
  };
  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };
  const remove = (idx: number) => onChange(list.filter((_, i) => i !== idx));
  const add = () => onChange([...list, { ...blankItem }]);

  return (
    <div className="list-editor-block">
      <div className="list-editor-head">
        <h4>
          {title} ({list.length})
        </h4>
        <button type="button" className="admin-secondary" onClick={add}>
          <Plus size={14} /> {addLabel}
        </button>
      </div>
      <div className="list-editor-rows">
        {list.map((item, idx) => (
          <div className="list-editor-card" key={idx}>
            <div className="list-editor-controls">
              <span>#{idx + 1}</span>
              <div>
                <button type="button" title="Monter" disabled={idx === 0} onClick={() => move(idx, -1)}>
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  title="Descendre"
                  disabled={idx === list.length - 1}
                  onClick={() => move(idx, 1)}
                >
                  <ArrowDown size={13} />
                </button>
                <button type="button" className="danger-text" title="Supprimer" onClick={() => remove(idx)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            <div className="editor-grid">
              {fields.map((f) => (
                <label className="editor-field" key={f.key}>
                  {f.label}
                  {f.area ? (
                    <textarea
                      rows={2}
                      value={item?.[f.key] || ''}
                      placeholder={f.placeholder}
                      onChange={(e) => updateItem(idx, f.key, e.target.value)}
                    />
                  ) : (
                    <input
                      value={item?.[f.key] || ''}
                      placeholder={f.placeholder}
                      onChange={(e) => updateItem(idx, f.key, e.target.value)}
                    />
                  )}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ContentEditor() {
  const [data, setData] = useState<any>(defaultContent);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(
    () =>
      listenDoc(
        'siteContent/main',
        (v) =>
          v &&
          setData({
            ...defaultContent,
            ...v,
            brand: { ...defaultContent.brand, ...(v.brand || {}) },
            hero: { ...defaultContent.hero, ...(v.hero || {}) },
            fibre: { ...defaultContent.fibre, ...(v.fibre || {}) },
            coverage: { ...defaultContent.coverage, ...(v.coverage || {}) },
            seo: { ...defaultContent.seo, ...(v.seo || {}) },
            social: { ...defaultContent.social, ...(v.social || {}) },
            sections: { ...defaultContent.sections, ...(v.sections || {}) },
          })
      ),
    []
  );

  const set = (section: string, key: string, value: any) =>
    setData((d: any) => ({ ...d, [section]: { ...d[section], [key]: value } }));

  const save = async () => {
    try {
      await saveDoc('siteContent/main', data);
      await logAdminAction('update', 'site_content', 'main', { sections: Object.keys(data) });
      setSaved(true);
      setError('');
      setTimeout(() => setSaved(false), 2500);
    } catch (e: any) {
      setError(e.message || 'Erreur lors de l’enregistrement.');
    }
  };

  const field = (label: string, section: string, key: string, area = false) => (
    <label className="editor-field">
      {label}
      {area ? (
        <textarea rows={3} value={data[section]?.[key] || ''} onChange={(e) => set(section, key, e.target.value)} />
      ) : (
        <input value={data[section]?.[key] || ''} onChange={(e) => set(section, key, e.target.value)} />
      )}
    </label>
  );

  return (
    <div className="admin-content">
      <div className="page-intro">
        <div>
          <h2>Contenu du site</h2>
          <p>Modifiez les textes, coordonnées, agences, couverture et sections sans toucher au code.</p>
        </div>
        <button type="button" className="admin-primary save-button" onClick={save}>
          Enregistrer les modifications
        </button>
      </div>
      {saved && <div className="success-box">Modifications enregistrées dans Firestore.</div>}
      {error && <div className="error-box">{error}</div>}

      <section className="admin-panel">
        <h3>Identité et contact</h3>
        <div className="editor-grid">
          {field('Nom de marque', 'brand', 'name')}
          {field('Signature', 'brand', 'tagline')}
          {field('Téléphone principal', 'brand', 'phone1')}
          {field('Téléphone secondaire', 'brand', 'phone2')}
          {field('E-mail service client', 'brand', 'email')}
          {field('Ligne Pro SWEBiz 24/7', 'brand', 'nocPhone')}
          {field('E-mail Pro SWEBiz / NOC', 'brand', 'nocEmail')}
          {field('Horaires d’ouverture', 'brand', 'hours')}
          {field('WhatsApp (indicatif + numéro)', 'brand', 'whatsapp')}
          {field('Villes couvertes', 'brand', 'city')}
          {field('Adresse / siège social', 'brand', 'address')}
          <div className="editor-field">
            URL du logo (facultatif)
            <input value={data.brand?.logoUrl || ''} onChange={(e) => set('brand', 'logoUrl', e.target.value)} />
            <MediaPicker onSelect={(url) => set('brand', 'logoUrl', url)} />
          </div>
        </div>
      </section>

      <section className="admin-panel">
        <h3>Section d’accueil</h3>
        <div className="editor-grid">
          {field('Surtitre', 'hero', 'eyebrow')}
          {field('Titre principal', 'hero', 'title')}
          {field('Sous-titre', 'hero', 'subtitle', true)}
          {field('Description', 'hero', 'description', true)}
          {field('Texte bouton principal', 'hero', 'primaryCta')}
          {field('Texte bouton secondaire', 'hero', 'secondaryCta')}
          <div className="editor-field">
            URL image de couverture
            <input value={data.hero?.imageUrl || ''} onChange={(e) => set('hero', 'imageUrl', e.target.value)} />
            <MediaPicker onSelect={(url) => set('hero', 'imageUrl', url)} />
          </div>
        </div>
      </section>

      <section className="admin-panel">
        <h3>Section fibre optique &amp; Couverture</h3>
        <div className="editor-grid">
          {field('Titre fibre', 'fibre', 'title')}
          {field('Description fibre', 'fibre', 'description', true)}
          {field('Mention technique / disponibilité', 'fibre', 'note', true)}
          {field('Note couverture Satellite / nationale', 'coverage', 'note', true)}
          <label className="editor-field">
            Régions couvertes (séparées par virgule)
            <input
              value={(data.coverage?.regions || []).join(', ')}
              onChange={(e) =>
                set(
                  'coverage',
                  'regions',
                  e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                )
              }
            />
          </label>
          <label className="editor-field">
            Villes fibre (séparées par virgule)
            <input
              value={(data.coverage?.cities || []).join(', ')}
              onChange={(e) =>
                set(
                  'coverage',
                  'cities',
                  e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                )
              }
            />
          </label>
        </div>
        <label className="editor-field">
          Arguments fibre (un par ligne)
          <textarea
            rows={4}
            value={(data.fibre?.benefits || []).join('\n')}
            onChange={(e) => set('fibre', 'benefits', e.target.value.split('\n'))}
          />
        </label>
      </section>

      <section className="admin-panel">
        <h3>Blocs éditoriaux structurés</h3>
        <ListEditor
          title="Cartes avantages"
          items={data.advantages || []}
          blankItem={{ title: '', text: '', icon: 'wifi' }}
          addLabel="Ajouter un avantage"
          fields={[
            { key: 'title', label: 'Titre', placeholder: 'Ex. Réseau 100 % Fibre FTTx' },
            { key: 'icon', label: 'Icône (wifi, sliders, tv)', placeholder: 'wifi' },
            { key: 'text', label: 'Texte', area: true },
          ]}
          onChange={(v) => setData((d: any) => ({ ...d, advantages: v }))}
        />
        <ListEditor
          title="Étapes de souscription"
          items={data.howItWorks || []}
          blankItem={{ title: '', text: '' }}
          addLabel="Ajouter une étape"
          fields={[
            { key: 'title', label: 'Titre de l’étape' },
            { key: 'text', label: 'Description', area: true },
          ]}
          onChange={(v) => setData((d: any) => ({ ...d, howItWorks: v }))}
        />
        <ListEditor
          title="Agences SWEcom"
          items={data.agencies || []}
          blankItem={{ city: 'Douala', name: '', address: '', phone: '' }}
          addLabel="Ajouter une agence"
          fields={[
            { key: 'city', label: 'Ville', placeholder: 'Douala / Yaoundé…' },
            { key: 'name', label: 'Nom de l’agence', placeholder: 'Agence Akwa' },
            { key: 'address', label: 'Adresse / repère' },
            { key: 'phone', label: 'Téléphone', placeholder: '+237 6XX XX XX XX' },
          ]}
          onChange={(v) => setData((d: any) => ({ ...d, agencies: v }))}
        />
        <ListEditor
          title="Questions fréquentes (FAQ)"
          items={data.faq || []}
          blankItem={{ question: '', answer: '' }}
          addLabel="Ajouter une question"
          fields={[
            { key: 'question', label: 'Question' },
            { key: 'answer', label: 'Réponse', area: true },
          ]}
          onChange={(v) => setData((d: any) => ({ ...d, faq: v }))}
        />
      </section>

      <section className="admin-panel">
        <h3>Affichage des sections</h3>
        <div className="toggle-grid">
          {Object.entries({
            showFibre: 'Section fibre',
            showInternet: 'Forfaits Internet',
            showTv: 'Bouquets TV',
            showAdvantages: 'Avantages',
            showAgencies: 'Couverture & agences',
            showTestimonials: 'Témoignages',
            showArticles: 'Articles',
            showFaq: 'FAQ',
          }).map(([k, v]) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={data.sections?.[k] !== false}
                onChange={(e) => set('sections', k, e.target.checked)}
              />
              {v}
            </label>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <h3>Référencement naturel (SEO)</h3>
        <div className="editor-grid">
          {field('Titre SEO', 'seo', 'title')}
          {field('Mots-clés', 'seo', 'keywords')}
          {field('Description SEO', 'seo', 'description', true)}
        </div>
      </section>

      <section className="admin-panel">
        <h3>Réseaux sociaux</h3>
        <div className="editor-grid">
          {field('Facebook', 'social', 'facebook')}
          {field('Instagram', 'social', 'instagram')}
          {field('LinkedIn', 'social', 'linkedin')}
          {field('TikTok', 'social', 'tiktok')}
        </div>
      </section>

      <button type="button" className="admin-primary" onClick={save}>
        Enregistrer tout le contenu
      </button>
    </div>
  );
}
