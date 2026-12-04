import { useEffect, useState } from 'react';
import { listenCollection, removeRecord, saveDoc } from '../lib/data';
import { defaultInternetPlans, defaultTvPlans } from '../lib/defaults';
import { logAdminAction } from '../lib/audit';

export default function OffersManager() {
  const [plans, setPlans] = useState<any[]>(defaultInternetPlans);
  const [tv, setTv] = useState<any[]>(defaultTvPlans);
  const [kind, setKind] = useState<'internet' | 'tv'>('internet');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [unsavedIds, setUnsavedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let seededInternet = false;
    let seededTv = false;
    const parseSpeed = (p: any) => parseFloat(String(p?.speed || '').replace(/[^\d.]/g, '')) || 0;
    const a = listenCollection('internetPlans', (v) => {
      if (v.length) {
        setPlans(v.sort((x, y) => Number(x.order ?? parseSpeed(x)) - Number(y.order ?? parseSpeed(y))));
      } else if (!seededInternet) {
        seededInternet = true;
        Promise.all(defaultInternetPlans.map(({ id, ...rest }, idx) => saveDoc(`internetPlans/${id}`, { ...rest, order: idx + 1 }))).catch(() => {
          seededInternet = false;
        });
      }
    });
    const b = listenCollection('tvPlans', (v) => {
      if (v.length) {
        setTv(v.sort((x, y) => Number(x.order ?? x.price ?? 0) - Number(y.order ?? y.price ?? 0)));
      } else if (!seededTv) {
        seededTv = true;
        Promise.all(defaultTvPlans.map(({ id, ...rest }, idx) => saveDoc(`tvPlans/${id}`, { ...rest, order: idx + 1 }))).catch(() => {
          seededTv = false;
        });
      }
    });
    return () => {
      a();
      b();
    };
  }, []);

  const rows = kind === 'internet' ? plans : tv;
  const update = (id: string, key: string, value: any) => {
    const setter = kind === 'internet' ? setPlans : setTv;
    setter((old: any[]) => old.map((p) => (p.id === id ? { ...p, [key]: value } : p)));
    setUnsavedIds((u) => ({ ...u, [id]: true }));
  };

  const save = async (p: any) => {
    setError('');
    try {
      const { id, ...rest } = p;
      await saveDoc(`${kind === 'internet' ? 'internetPlans' : 'tvPlans'}/${id}`, rest);
      await logAdminAction('update', kind === 'internet' ? 'internet_plan' : 'tv_plan', id, {
        name: p.name,
        price: p.price,
      });
      setUnsavedIds((u) => ({ ...u, [id]: false }));
      setMessage('Offre enregistrée dans Firestore.');
      setTimeout(() => setMessage(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Impossible d’enregistrer cette offre dans Firestore.');
    }
  };

  const add = () => {
    const id = `offre-${Date.now()}`;
    const nextOrder = rows.length + 1;
    const p =
      kind === 'internet'
        ? { id, name: 'Nouvelle offre', speed: '05', price: 12000, description: 'Description', active: true, order: nextOrder }
        : { id, name: 'Nouveau bouquet', channels: '100+ chaînes', price: 3000, active: true, order: nextOrder };
    (kind === 'internet' ? setPlans : setTv)((old: any[]) => [...old, p]);
    setUnsavedIds((u) => ({ ...u, [id]: true }));
  };

  const del = async (id: string) => {
    if (!confirm('Supprimer cette offre ?')) return;
    setError('');
    try {
      await removeRecord(kind === 'internet' ? 'internetPlans' : 'tvPlans', id);
      await logAdminAction('delete', kind === 'internet' ? 'internet_plan' : 'tv_plan', id);
      (kind === 'internet' ? setPlans : setTv)((old: any[]) => old.filter((p) => p.id !== id));
    } catch (err: any) {
      setError(err.message || 'Suppression impossible.');
    }
  };

  return (
    <div className="admin-content">
      <div className="page-intro">
        <div>
          <h2>Offres &amp; tarifs</h2>
          <p>Gérez les forfaits Internet fibre et les bouquets TV.</p>
        </div>
        <button type="button" className="admin-primary" onClick={add}>
          + Ajouter une offre
        </button>
      </div>
      <div className="tabs">
        <button type="button" className={kind === 'internet' ? 'active' : ''} onClick={() => setKind('internet')}>
          Forfaits Internet
        </button>
        <button type="button" className={kind === 'tv' ? 'active' : ''} onClick={() => setKind('tv')}>
          Bouquets TV
        </button>
      </div>
      {message && <div className="success-box">{message}</div>}
      {error && <div className="error-box">{error}</div>}
      {rows.map((p) => (
        <div className="offer-edit" key={p.id}>
          <div className="editor-grid">
            <label className="editor-field">
              Nom
              <input value={p.name} onChange={(e) => update(p.id, 'name', e.target.value)} />
            </label>
            {kind === 'internet' ? (
              <label className="editor-field">
                Débit (Mbps)
                <input value={p.speed} onChange={(e) => update(p.id, 'speed', e.target.value)} />
              </label>
            ) : (
              <label className="editor-field">
                Chaînes annoncées
                <input value={p.channels} onChange={(e) => update(p.id, 'channels', e.target.value)} />
              </label>
            )}
            <label className="editor-field">
              Prix (FCFA/mois)
              <input type="number" value={p.price} onChange={(e) => update(p.id, 'price', Number(e.target.value))} />
            </label>
            <label className="editor-field">
              Ordre d’affichage
              <input
                type="number"
                value={p.order ?? 1}
                onChange={(e) => update(p.id, 'order', Number(e.target.value))}
              />
            </label>
            {kind === 'internet' && (
              <label className="editor-field">
                Description
                <input value={p.description || ''} onChange={(e) => update(p.id, 'description', e.target.value)} />
              </label>
            )}
          </div>
          <div className="offer-actions">
            <label>
              <input
                type="checkbox"
                checked={p.active !== false}
                onChange={(e) => update(p.id, 'active', e.target.checked)}
              />{' '}
              Visible sur le site
            </label>
            {kind === 'internet' && (
              <label>
                <input type="checkbox" checked={!!p.featured} onChange={(e) => update(p.id, 'featured', e.target.checked)} />{' '}
                Mise en avant
              </label>
            )}
            <button type="button" onClick={() => save(p)}>
              Enregistrer
            </button>
            <button type="button" className="danger-button" onClick={() => del(p.id)}>
              Supprimer
            </button>
            {unsavedIds[p.id] && <span className="unsaved-pill">Modifications non enregistrées</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
