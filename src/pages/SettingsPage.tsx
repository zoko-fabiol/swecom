import { useEffect, useState } from 'react';
import { listenDoc, saveDoc } from '../lib/data';
import { logAdminAction } from '../lib/audit';

export default function SettingsPage() {
  const [days, setDays] = useState('30');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    return listenDoc('appSettings/analytics', (v) => {
      if (v?.analysisDays && ['7', '30', '90'].includes(String(v.analysisDays))) {
        setDays(String(v.analysisDays));
      }
    });
  }, []);

  const saveSettings = async () => {
    setBusy(true);
    setMsg('');
    setError('');
    try {
      await saveDoc('appSettings/analytics', {
        analysisDays: Number(days),
        updatedAt: new Date(),
      });
      await logAdminAction('update', 'app_settings', 'analytics', { analysisDays: Number(days) });
      setMsg(`Paramètres enregistrés (${days} jours d’analyse sur le tableau de bord).`);
    } catch (err: any) {
      setError(err.message || 'Impossible d’enregistrer les paramètres.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-content">
      <div className="page-intro">
        <div>
          <h2>Paramètres</h2>
          <p>Configuration générale et préférences du tableau de bord.</p>
        </div>
        <button type="button" className="admin-primary save-button" disabled={busy} onClick={saveSettings}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
      {msg && <div className="success-box">{msg}</div>}
      {error && <div className="error-box">{error}</div>}
      <section className="admin-panel">
        <h3>Mesure d’audience</h3>
        <p className="panel-description">
          Les événements de consultation sont agrégés par jour dans Firestore via une Cloud Function. Les visites
          uniques sont une estimation par navigateur et ne sont pas assimilables à des personnes distinctes.
        </p>
        <label className="editor-field">
          Durée d’analyse affichée sur le tableau de bord
          <select value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">7 derniers jours</option>
            <option value="30">30 derniers jours</option>
            <option value="90">90 derniers jours</option>
          </select>
        </label>
      </section>
      <section className="admin-panel">
        <h3>Contrôles avant publication</h3>
        <ul className="check-list">
          <li>Publier les règles Firestore (firestore.rules) et les index composites (firestore.indexes.json).</li>
          <li>Déployer les Cloud Functions (trackSiteEvent, setAdminRole, logAdminAction) si plan Blaze activé.</li>
          <li>Configurer les comptes Cloudinary dans Médiathèque (Cloud Name + Upload Preset unsigned).</li>
          <li>Vérifier les tarifs, les coordonnées agences et les frais d’installation SWEcom.</li>
          <li>Ajouter les vrais logos, photos clients, articles et liens réseaux sociaux.</li>
        </ul>
      </section>
    </div>
  );
}
