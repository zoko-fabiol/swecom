import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Download, ExternalLink, MapPin, MessageCircle, Search, Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { removeRecord, updateRecord } from '../lib/data';
import { logAdminAction } from '../lib/audit';

function formatLeadDate(ts: any) {
  try {
    const d = ts?.toDate?.();
    return d ? d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  } catch {
    return '—';
  }
}

export default function LeadsManager() {
  const [leads, setLeads] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      query(collection(db, 'leads'), orderBy('createdAt', 'desc')),
      (s) => {
        setError('');
        setLeads(s.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => setError(err.message || 'Impossible de charger les prospects.')
    );
  }, []);

  const updateStatus = async (id: string, status: string) => {
    setError('');
    try {
      await updateRecord('leads', id, { status });
      await logAdminAction('change_status', 'lead', id, { status });
      setMsg('Statut mis à jour.');
      setTimeout(() => setMsg(''), 2000);
    } catch (err: any) {
      setError(err.message || 'Mise à jour du statut impossible.');
    }
  };

  const saveNotes = async (lead: any) => {
    setError('');
    try {
      const notes = notesDraft[lead.id] ?? lead.notes ?? '';
      await updateRecord('leads', lead.id, { notes });
      await logAdminAction('update_notes', 'lead', lead.id, { name: lead.name });
      setMsg(`Note enregistrée pour ${lead.name}.`);
      setTimeout(() => setMsg(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Enregistrement de la note impossible.');
    }
  };

  const remove = async (lead: any) => {
    if (!confirm(`Supprimer le prospect « ${lead.name} » ?`)) return;
    setError('');
    try {
      await removeRecord('leads', lead.id);
      await logAdminAction('delete', 'lead', lead.id, { name: lead.name });
      setMsg(`Prospect « ${lead.name} » supprimé.`);
      setTimeout(() => setMsg(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Suppression impossible.');
    }
  };

  const q = search.trim().toLowerCase();
  const shown = leads.filter((l) => {
    if (filter !== 'all' && l.status !== filter) return false;
    if (!q) return true;
    return [l.name, l.phone, l.city, l.district, l.address, l.offer, l.type]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const exportCsv = () => {
    const cols = ['Date', 'Nom', 'Telephone', 'Ville', 'Quartier', 'Adresse', 'GPS', 'SurPlace', 'Offre', 'Type', 'Statut', 'Message', 'Notes'];
    const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = shown.map((l) => [
      formatLeadDate(l.createdAt),
      l.name,
      l.phone,
      l.city,
      l.district,
      l.address,
      l.gpsLocation,
      l.inBuilding === true ? 'Oui (GPS)' : l.inBuilding === false ? 'Non (Google Maps)' : '',
      l.offer,
      l.type,
      l.status || 'new',
      l.message,
      l.notes,
    ]);
    const csv = [cols.map(escape).join(';'), ...rows.map((r) => r.map(escape).join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prospects-swecom-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-content">
      <div className="page-intro">
        <div>
          <h2>Gestion des prospects</h2>
          <p>Suivez les demandes d’éligibilité SWEHome et SWEBiz reçues depuis le site.</p>
        </div>
        <div className="leads-header-actions">
          <strong>{leads.length} demandes</strong>
          <button type="button" className="admin-secondary" onClick={exportCsv} disabled={shown.length === 0}>
            <Download size={14} /> Exporter CSV
          </button>
        </div>
      </div>

      <div className="leads-toolbar">
        <div className="tabs">
          {[
            ['all', 'Toutes'],
            ['new', 'Nouvelles'],
            ['contacted', 'Contactées'],
            ['qualified', 'Éligibles'],
            ['closed', 'Clôturées'],
          ].map(([v, l]) => (
            <button type="button" className={filter === v ? 'active' : ''} onClick={() => setFilter(v)} key={v}>
              {l}
            </button>
          ))}
        </div>
        <div className="leads-search">
          <Search size={14} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher nom, téléphone, ville, quartier…"
          />
        </div>
      </div>

      {msg && <div className="success-box">{msg}</div>}
      {error && <div className="error-box">{error}</div>}

      <div className="admin-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Client</th>
                <th>Contact</th>
                <th>Localisation</th>
                <th>Offre &amp; Message</th>
                <th>Notes internes</th>
                <th>Statut &amp; Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => {
                const phoneDigits = String(l.phone || '').replace(/[^0-9]/g, '');
                const waNum = phoneDigits.startsWith('237') ? phoneDigits : `237${phoneDigits}`;
                return (
                  <tr key={l.id}>
                    <td>{formatLeadDate(l.createdAt)}</td>
                    <td>
                      <b>{l.name}</b>
                      <small className="table-sub">{l.type || 'eligibility'}</small>
                    </td>
                    <td>
                      <a href={`tel:${l.phone}`}>{l.phone}</a>
                      {phoneDigits.length >= 6 && (
                        <a
                          className="wa-mini-link"
                          href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                            `Bonjour ${l.name}, suite à votre demande SWEcom (${l.offer || 'Fibre optique'}), notre équipe vous contacte.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <MessageCircle size={12} /> WhatsApp
                        </a>
                      )}
                    </td>
                    <td>
                      {[l.city, l.district, l.address].filter(Boolean).join(' — ')}
                      {l.gpsLocation && (
                        <a
                          className="gps-admin-link"
                          href={l.gpsLocation}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <MapPin size={12} />{' '}
                          {l.gpsSource === 'browser_gps' ? 'GPS sur place' : 'Google Maps'}{' '}
                          <ExternalLink size={11} />
                        </a>
                      )}
                    </td>
                    <td>
                      <b>{l.offer || 'À conseiller'}</b>
                      <small className="table-sub">{l.message || '—'}</small>
                    </td>
                    <td>
                      <div className="lead-notes-cell">
                        <input
                          value={notesDraft[l.id] ?? l.notes ?? ''}
                          onChange={(e) => setNotesDraft((n) => ({ ...n, [l.id]: e.target.value }))}
                          placeholder="Suivi commercial…"
                        />
                        <button type="button" onClick={() => saveNotes(l)}>
                          OK
                        </button>
                      </div>
                    </td>
                    <td>
                      <div className="lead-actions-cell">
                        <select value={l.status || 'new'} onChange={(e) => updateStatus(l.id, e.target.value)}>
                          <option value="new">Nouvelle</option>
                          <option value="contacted">Contactée</option>
                          <option value="qualified">Éligible</option>
                          <option value="closed">Clôturée</option>
                        </select>
                        <button
                          type="button"
                          className="lead-delete-btn"
                          title="Supprimer ce prospect"
                          onClick={() => remove(l)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!shown.length && <div className="empty-state">Aucune demande dans cette catégorie.</div>}
      </div>
    </div>
  );
}
