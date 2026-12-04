import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Eye, MessageSquare, MousePointerClick, Smartphone, TrendingUp, Users } from 'lucide-react';
import { db, firebaseConfigured } from '../lib/firebase';
import { listenDoc, recentLeadsQuery } from '../lib/data';
import { useAuth } from '../components/AuthProvider';

export default function Dashboard() {
  const { role } = useAuth();
  const showTraffic = role === 'super_admin' || role === 'admin';
  const [stats, setStats] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [analysisDays, setAnalysisDays] = useState(30);
  const [statsError, setStatsError] = useState('');
  const [leadsError, setLeadsError] = useState('');

  useEffect(() => {
    if (!showTraffic) return;
    return listenDoc('appSettings/analytics', (v) => {
      if (v?.analysisDays && [7, 30, 90].includes(Number(v.analysisDays))) {
        setAnalysisDays(Number(v.analysisDays));
      }
    });
  }, [showTraffic]);

  useEffect(() => {
    if (!db) return;
    setStatsError('');
    setLeadsError('');

    const u = showTraffic
      ? onSnapshot(
          collection(db, 'siteStatsDaily'),
          (s) => {
            setStatsError('');
            setStats(
              s.docs
                .map((d) => ({ date: d.id, ...d.data() }))
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(-analysisDays)
            );
          },
          (err) => setStatsError(err.message || 'Lecture des statistiques refusée par Firestore.')
        )
      : () => {};

    const q = recentLeadsQuery();
    const l = q
      ? onSnapshot(
          q,
          (s) => {
            setLeadsError('');
            setLeads(s.docs.map((d) => ({ id: d.id, ...d.data() })));
          },
          (err) => setLeadsError(err.message || 'Lecture des prospects refusée par Firestore.')
        )
      : () => {};

    return () => {
      u();
      l();
    };
  }, [showTraffic, analysisDays]);

  const views = stats.reduce((n, s) => n + (s.pageViews || 0), 0);
  const devices = stats.reduce((n, s) => n + (s.uniqueDevices || 0), 0);
  const clicks = stats.reduce((n, s) => n + (s.whatsappClicks || 0), 0);
  const newLeads = leads.filter((l) => l.status === 'new').length;
  const data = stats.map((s) => ({
    date: s.date.slice(5),
    visites: s.pageViews || 0,
    appareils: s.uniqueDevices || 0,
    whatsapp: s.whatsappClicks || 0,
  }));

  const dbConnected = firebaseConfigured && Boolean(db) && !statsError && !leadsError;

  return (
    <div className="admin-content">
      <div className="page-intro">
        <div>
          <h2>Vue d'ensemble</h2>
          <p>Suivez les performances du site et vos demandes commerciales en temps réel.</p>
        </div>
        <span className="live-pill">
          {dbConnected ? '● Firebase connecté (temps réel)' : '● Connexion Firebase incomplète'}
        </span>
      </div>

      {(statsError || leadsError) && (
        <div className="error-box">
          {statsError || leadsError} Vérifiez le déploiement de <code>firestore.rules</code> et votre rôle administrateur.
        </div>
      )}

      <div className="stat-grid">
        {showTraffic && (
          <Stat
            icon={<Eye />}
            label="Pages vues"
            value={views}
            hint={`Toutes visites (${analysisDays} derniers jours)`}
          />
        )}
        {showTraffic && (
          <Stat
            icon={<Smartphone />}
            label="Appareils / jour"
            value={devices}
            hint="Visiteurs distincts estimés par navigateur"
          />
        )}
        <Stat icon={<Users />} label="Prospects récents" value={leads.length} hint={`${newLeads} nouvelles demandes`} />
        {showTraffic && (
          <Stat icon={<MousePointerClick />} label="Clics WhatsApp" value={clicks} hint="Clics sortants mesurés" />
        )}
        <Stat icon={<MessageSquare />} label="À traiter" value={newLeads} hint="Prospects au statut nouveau" />
      </div>

      {showTraffic && (
        <div className="admin-panel">
          <div className="panel-heading">
            <div>
              <h3>Activité du site</h3>
              <p>Pages vues quotidiennes &amp; clics WhatsApp — {analysisDays} derniers jours</p>
            </div>
            <TrendingUp />
          </div>
          <div className="chart-wrap">
            {data.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="blueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#078fe8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#078fe8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2f7" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="visites" name="Pages vues" stroke="#078fe8" fill="url(#blueFill)" strokeWidth={3} />
                  <Area type="monotone" dataKey="whatsapp" name="Clics WhatsApp" stroke="#14c97e" fillOpacity={0} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">
                Les statistiques apparaîtront en direct dès les premières visites sur le site public.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="admin-panel">
        <div className="panel-heading">
          <div>
            <h3>Dernières demandes</h3>
            <p>Les prospects qui ont contacté SWEcom depuis le site.</p>
          </div>
        </div>
        {leads.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Téléphone</th>
                  <th>Zone</th>
                  <th>Offre</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {leads.slice(0, 8).map((l) => (
                  <tr key={l.id}>
                    <td>{l.name || '—'}</td>
                    <td>{l.phone || '—'}</td>
                    <td>{[l.city, l.district].filter(Boolean).join(', ') || '—'}</td>
                    <td>{l.offer || '—'}</td>
                    <td>
                      <span className="status-tag">{l.status || 'new'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">Aucun prospect pour le moment.</div>
        )}
      </div>
      <p className="admin-footnote">
        Les pages vues comptent chaque visite du site (y compris plusieurs passages depuis un même appareil) ; le compteur
        d’appareils estime les navigateurs uniques par jour.
      </p>
    </div>
  );
}

function Stat({ icon, label, value, hint }: any) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value.toLocaleString('fr-FR')}</strong>
      <small>{hint}</small>
    </div>
  );
}
