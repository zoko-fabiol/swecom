import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Globe, Headphones, Network, Phone, ShieldCheck, Zap } from 'lucide-react';
import { addRecord, listenDoc, trackAction } from '../lib/data';
import { defaultContent } from '../lib/defaults';

const RealisticEnterpriseCampus3D = lazy(() => import('../components/RealisticEnterpriseCampus3D'));

export default function BusinessPage() {
  const [brand, setBrand] = useState<any>(defaultContent.brand);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    district: '',
    address: '',
    offer: 'SWEBiz Fibre Dédiée',
    message: '',
  });
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'SWEBiz Entreprises & Interconnexion | SWEcom Always';
    return listenDoc('siteContent/main', (v) => {
      if (v?.brand) setBrand({ ...defaultContent.brand, ...v.brand });
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await addRecord('leads', { ...form, type: 'swebiz', source: 'website' });
      setSent(true);
    } catch {
      alert(
        'Impossible d’envoyer votre demande pour le moment. Contactez le NOC au ' +
          (brand.nocPhone || '+237 654 96 30 47')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="subpage-shell">
      <header className="site-header">
        <Link className="logo" to="/">
          {brand.logoUrl ? (
            <img className="site-logo-image" src={brand.logoUrl} alt={brand.name} />
          ) : (
            <span className="logo-symbol">S</span>
          )}
          <span>
            {brand.name}
            <small>{brand.tagline}</small>
          </span>
        </Link>
        <Link className="nav-button" to="/">
          <ArrowLeft size={15} /> Retour au site
        </Link>
      </header>

      <main className="subpage-main">
        <section className="subpage-hero-grid">
          <div className="subpage-hero">
            <span className="kicker">SOLUTIONS ENTREPRISES — SWEBiz</span>
            <h1>
              De nos serveurs jusqu’à vos bureaux, jusqu’à <em>1 Gbps</em> par fibre optique.
            </h1>
            <p>
              Des liaisons directes par fibre optique conçues pour les TPE, PME, banques, institutions et entreprises
              multi-sites au Cameroun, avec suivi technique continu 24h/24 et 7j/7.
            </p>
          </div>
          <div className="campus-viewport-wrap business-3d-frame">
            <Suspense fallback={<div className="scene-3d-fallback" />}>
              <RealisticEnterpriseCampus3D alwaysLit={true} />
            </Suspense>
            <div className="campus-hint-bar">
              <span>De nos serveurs vers vos bureaux et vos maisons en fibre optique</span>
            </div>
          </div>
        </section>

        <section className="subpage-cards">
          <article className="subpage-card">
            <Zap />
            <h3>Internet rapide &amp; garanti</h3>
            <p>
              Une connexion stable de nos serveurs vers vos bureaux (même vitesse en envoi et réception) jusqu’à 1 Gbps
              pour vos logiciels, visioconférences et sauvegardes.
            </p>
          </article>
          <article className="subpage-card">
            <Network />
            <h3>Reliez tous vos bureaux entre eux</h3>
            <p>
              Connectez votre siège social, vos agences et vos entrepôts par fibre optique privée jusqu’à 1 Gbps,
              partout dans la ville.
            </p>
          </article>
          <article className="subpage-card">
            <Headphones />
            <h3>Assistance dédiée 24/7</h3>
            <p>
              Ligne directe entreprises : <b>{brand.nocPhone || '+237 654 96 30 47'}</b> —{' '}
              <b>{brand.nocEmail || 'noc@swecom.cm'}</b>.
            </p>
          </article>
          <article className="subpage-card">
            <Globe />
            <h3>Couverture multi-villes &amp; Satellite</h3>
            <p>
              Fibre optique à Douala, Yaoundé, Kribi, Limbé, Buea, Bafoussam, Kumba, Bamenda, Tiko et Mutenguene,
              complétée par le Satellite national.
            </p>
          </article>
        </section>

        <section className="eligibility-modern-grid subpage-form-section">
          <div>
            <span className="kicker">ÉTUDE TECHNIQUE &amp; DEVIS PRO</span>
            <h2 className="modern-h2">
              Parlez-nous de votre <em>infrastructure.</em>
            </h2>
            <p className="modern-lead">
              Nos ingénieurs réseau étudient votre localisation, vos besoins en débit garanti ou en interconnexion et
              vous répondent rapidement.
            </p>
            <div className="contact-cards-mini">
              <a className="contact-chip pro" href={`tel:${String(brand.nocPhone || '+237654963047').replace(/\s+/g, '')}`}>
                <Phone size={16} /> NOC 24/7 : {brand.nocPhone || '+237 654 96 30 47'}
              </a>
              <span className="contact-chip">
                <ShieldCheck size={16} /> {brand.nocEmail || 'noc@swecom.cm'}
              </span>
              <a
                className="contact-chip"
                href={`https://wa.me/${(brand.whatsapp || '237677802654').replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackAction('whatsapp_click', '/entreprises')}
              >
                WhatsApp Pro
              </a>
            </div>
          </div>

          <form className="lead-form" onSubmit={submit}>
            {sent ? (
              <div className="success-message">
                <CheckCircle2 size={38} />
                <h3>Demande SWEBiz envoyée !</h3>
                <p>Notre équipe entreprises / NOC vous contactera très prochainement.</p>
              </div>
            ) : (
              <>
                <h3>Demander une étude SWEBiz</h3>
                <div className="form-row">
                  <label>
                    Entreprise / Contact
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Raison sociale ou nom"
                    />
                  </label>
                  <label>
                    Téléphone
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="6XX XX XX XX"
                    />
                  </label>
                </div>
                <div className="form-row">
                  <label>
                    Ville
                    <input
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Ex. Douala, Yaoundé"
                    />
                  </label>
                  <label>
                    Quartier / Zone
                    <input
                      required
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      placeholder="Ex. Akwa, Bonanjo, Bastos"
                    />
                  </label>
                </div>
                <label>
                  Adresse ou sites à relier
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Ex. Siège Akwa → Agence Bonabéri"
                  />
                </label>
                <label>
                  Besoin principal
                  <select value={form.offer} onChange={(e) => setForm({ ...form, offer: e.target.value })}>
                    <option value="SWEBiz Fibre Dédiée">SWEBiz Fibre Dédiée (haut débit garanti)</option>
                    <option value="SWEBiz Interconnexion de sites">Interconnexion de sites distants</option>
                    <option value="SWEBiz + TV / Satellite">Pack Entreprise + TV / Satellite</option>
                  </select>
                </label>
                <label>
                  Détails techniques (débit souhaité, nombre de sites…)
                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Précisez vos contraintes ou horaires de rappel…"
                  />
                </label>
                <button className="orange-btn full" disabled={busy}>
                  {busy ? 'Envoi…' : 'Envoyer la demande SWEBiz'} <ArrowRight size={17} />
                </button>
              </>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}
