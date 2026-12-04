import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Crosshair,
  ExternalLink,
  Headphones,
  Home,
  Mail,
  MapPin,
  Menu,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  Tv,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  addRecord,
  listenCollection,
  listenPublishedCollection,
  listenDoc,
  trackAction,
} from '../lib/data';
import { defaultContent, defaultInternetPlans, defaultTvPlans } from '../lib/defaults';

const HeroSwitch3D = lazy(() => import('../components/HeroSwitch3D'));
const ScrollCableRJ45 = lazy(() => import('../components/ScrollCableRJ45'));
const RealisticEnterpriseCampus3D = lazy(() => import('../components/RealisticEnterpriseCampus3D'));

function mergeContent(remote: any) {
  if (!remote) return defaultContent;
  return {
    ...defaultContent,
    ...remote,
    brand: { ...defaultContent.brand, ...(remote.brand || {}) },
    hero: { ...defaultContent.hero, ...(remote.hero || {}) },
    fibre: { ...defaultContent.fibre, ...(remote.fibre || {}) },
    coverage: { ...defaultContent.coverage, ...(remote.coverage || {}) },
    seo: { ...defaultContent.seo, ...(remote.seo || {}) },
    social: { ...defaultContent.social, ...(remote.social || {}) },
    sections: { ...defaultContent.sections, ...(remote.sections || {}) },
    advantages:
      Array.isArray(remote.advantages) && remote.advantages.length ? remote.advantages : defaultContent.advantages,
    howItWorks:
      Array.isArray(remote.howItWorks) && remote.howItWorks.length ? remote.howItWorks : defaultContent.howItWorks,
    agencies: Array.isArray(remote.agencies) && remote.agencies.length ? remote.agencies : defaultContent.agencies,
    faq: Array.isArray(remote.faq) && remote.faq.length ? remote.faq : defaultContent.faq,
  };
}

export default function PublicSite() {
  const [content, setContent] = useState<any>(defaultContent);
  const [plans, setPlans] = useState<any[]>(defaultInternetPlans);
  const [tv, setTv] = useState<any[]>(defaultTvPlans);
  const [articles, setArticles] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [menu, setMenu] = useState(false);
  const [faq, setFaq] = useState(-1);
  const [agencyCity, setAgencyCity] = useState('Toutes');
  const [scrolled, setScrolled] = useState(false);
  const [campusLit, setCampusLit] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    district: '',
    address: '',
    offer: '',
    message: '',
  });
  const [inBuilding, setInBuilding] = useState<boolean | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [googleMapsInput, setGoogleMapsInput] = useState('');
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const a = listenDoc('siteContent/main', (v) => v && setContent(mergeContent(v)));
    const b = listenCollection('internetPlans', (v) => v.length && setPlans(v));
    const c = listenCollection('tvPlans', (v) => v.length && setTv(v));
    const d = listenPublishedCollection('articles', setArticles);
    const f = listenPublishedCollection('testimonials', setTestimonials);
    return () => {
      a();
      b();
      c();
      d();
      f();
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onConnected = (e: Event) => setCampusLit(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('swecom-rj45-connected', onConnected);
    return () => window.removeEventListener('swecom-rj45-connected', onConnected);
  }, []);

  const brand = content.brand || defaultContent.brand;
  const coverage = content.coverage || defaultContent.coverage;
  const agencies: any[] = content.agencies || defaultContent.agencies;
  const parseSpeed = (p: any) => parseFloat(String(p?.speed || '').replace(/[^\d.]/g, '')) || 0;
  const sortedPlans = [...plans]
    .filter((p) => p.active !== false)
    .sort((a, b) => parseSpeed(a) - parseSpeed(b) || Number(a.price ?? 0) - Number(b.price ?? 0));

  useEffect(() => {
    const seo = content.seo || defaultContent.seo;
    document.title = seo.title || 'SWEcom Always';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute('content', seo.description || 'Internet par fibre optique et télévision SWEcom Always.');
    }
  }, [content.seo]);

  const parseGoogleMapsValue = (raw: string): string | null => {
    const val = raw.trim();
    if (!val) return null;
    const coordMatch = val.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (coordMatch) {
      const lat = Number(coordMatch[1]);
      const lng = Number(coordMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
      }
      return null;
    }
    try {
      const url = new URL(val);
      if (!['http:', 'https:'].includes(url.protocol)) return null;
      const host = url.hostname.toLowerCase();
      const isGoogleMaps =
        host === 'maps.app.goo.gl' ||
        host === 'maps.google.com' ||
        host.endsWith('.maps.google.com') ||
        (host === 'goo.gl' && url.pathname.startsWith('/maps')) ||
        (host.includes('google.') && (url.pathname.includes('/maps') || url.searchParams.has('q')));
      return isGoogleMaps ? val : null;
    } catch {
      return null;
    }
  };

  const requestBrowserGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError(
        'La géolocalisation n’est pas disponible sur cet appareil. Choisissez « Non » et collez un lien Google Maps.'
      );
      return;
    }
    setGpsBusy(true);
    setGpsError('');
    setFormError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsBusy(false);
      },
      (err) => {
        setGpsBusy(false);
        setGpsCoords(null);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            'Autorisation GPS refusée. Acceptez la localisation dans votre navigateur pour continuer, ou choisissez « Non » pour coller un lien Google Maps.'
          );
        } else {
          setGpsError(
            'Impossible de récupérer votre position GPS pour le moment. Réessayez ou choisissez « Non » pour coller un lien Google Maps.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const chooseInBuilding = (value: boolean) => {
    setInBuilding(value);
    setFormError('');
    if (value) {
      requestBrowserGps();
    } else {
      setGpsError('');
    }
  };

  const validatedMapsUrl = inBuilding === false ? parseGoogleMapsValue(googleMapsInput) : null;
  const resolvedGpsLocation =
    inBuilding === true && gpsCoords
      ? `https://www.google.com/maps?q=${gpsCoords.lat.toFixed(6)},${gpsCoords.lng.toFixed(6)}`
      : validatedMapsUrl;
  const locationReady = Boolean(resolvedGpsLocation);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (inBuilding === null) {
      setFormError('Veuillez indiquer si vous êtes actuellement dans le bâtiment qui doit recevoir la fibre.');
      return;
    }
    if (inBuilding && !gpsCoords) {
      setFormError('La capture de votre position GPS est obligatoire lorsque vous êtes sur place.');
      return;
    }
    if (!inBuilding && !validatedMapsUrl) {
      setFormError(
        'Veuillez coller un lien Google Maps valide (ex. https://maps.app.goo.gl/...) ou des coordonnées GPS (ex. 4.0511, 9.7679).'
      );
      return;
    }

    setBusy(true);
    try {
      await addRecord('leads', {
        ...form,
        type: 'eligibility',
        source: 'website',
        inBuilding,
        gpsSource: inBuilding ? 'browser_gps' : 'google_maps_link',
        gpsLocation: resolvedGpsLocation,
        ...(inBuilding && gpsCoords?.accuracy ? { gpsAccuracy: Math.round(gpsCoords.accuracy) } : {}),
      });
      setSent(true);
    } catch {
      setFormError(
        'Impossible d’envoyer la demande pour le moment. Vérifiez vos informations ou contactez-nous sur WhatsApp.'
      );
    } finally {
      setBusy(false);
    }
  };

  const wa = `https://wa.me/${(brand.whatsapp || '237677802654').replace(/[^0-9]/g, '')}`;
  const showFibre = content.sections?.showFibre !== false;
  const showAdvantages = content.sections?.showAdvantages !== false;
  const showInternet = content.sections?.showInternet !== false;
  const showTv = content.sections?.showTv !== false;
  const showAgencies = content.sections?.showAgencies !== false && agencies.length > 0;
  const showTestimonials = content.sections?.showTestimonials !== false && testimonials.length > 0;
  const showArticles = content.sections?.showArticles !== false && articles.length > 0;
  const showFaq = content.sections?.showFaq !== false;

  const navItems: Array<[string, string]> = [
    ['Accueil', '#home'],
    ...(showFibre ? [['Technologie', '#fibre'] as [string, string]] : []),
    ...(showInternet ? [['Forfaits', '#offers'] as [string, string]] : []),
    ...(showTv ? [['TV', '#tv'] as [string, string]] : []),
    ...(showAgencies ? [['Agences', '#agences'] as [string, string]] : []),
    ...(showArticles ? [['Actualités', '#actualites'] as [string, string]] : []),
    ...(showTestimonials ? [['Avis', '#temoignages'] as [string, string]] : []),
    ...(showFaq ? [['FAQ', '#faq'] as [string, string]] : []),
  ];

  const agencyCities = ['Toutes', ...Array.from(new Set(agencies.map((a) => String(a.city || 'Autres'))))];
  const visibleAgencies =
    agencyCity === 'Toutes' ? agencies : agencies.filter((a) => String(a.city || 'Autres') === agencyCity);
  const socialLinks = Object.entries(content.social || {}).filter(([, url]) => typeof url === 'string' && url.trim());

  return (
    <div className="public-site">
      {/* Câble RJ45 3D en arrière-plan (z-index: 1), derrière les éléments du site */}
      <Suspense fallback={null}>
        <ScrollCableRJ45 targetId="campus-3d" />
      </Suspense>

      <header className={scrolled ? 'site-header glass-header scrolled' : 'site-header glass-header'}>
        <a className="logo" href="#home">
          {brand.logoUrl ? (
            <img className="site-logo-image" src={brand.logoUrl} alt={brand.name} />
          ) : (
            <span className="logo-symbol">S</span>
          )}
          <span>
            {brand.name}
            <small>{brand.tagline}</small>
          </span>
        </a>
        <button
          type="button"
          className="mobile-menu"
          aria-label={menu ? 'Fermer le menu de navigation' : 'Ouvrir le menu de navigation'}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <nav className={menu ? 'site-nav open' : 'site-nav'} aria-label="Navigation principale">
          {navItems.map(([t, h]) => (
            <a href={h} key={h} onClick={() => setMenu(false)}>
              {t}
            </a>
          ))}
          <Link to="/entreprises" onClick={() => setMenu(false)}>
            SWEBiz Pro
          </Link>
          <a className="nav-button" href="#eligibility" onClick={() => setMenu(false)}>
            Tester mon éligibilité <ArrowUpRight size={15} />
          </a>
        </nav>
      </header>

      <main className="page-conduit-content">
        {/* HERO — SWITCH OPTIQUE 3D FIXE (AUCUN CONTRÔLE SOURIS) */}
        <section className="hero-3d-shell" id="home">
          <div className="hero-3d-backdrop" aria-hidden="true" />
          <div className="public-hero hero-dark-grid">
            <div className="hero-text">
              <span className="kicker hero-pill-kicker">
                <Sparkles size={13} /> {content.hero.eyebrow}
              </span>
              <h1>
                {content.hero.title.split('fibre optique')[0]}
                <em>{content.hero.title.includes('fibre optique') ? 'fibre optique' : ''}</em>
                {content.hero.title.includes('fibre optique') ? ' chez vous.' : ''}
              </h1>
              <p className="hero-lead">{content.hero.subtitle}</p>
              <p className="muted">{content.hero.description}</p>
              <div className="hero-buttons">
                <a className="orange-btn" href="#offers">
                  {content.hero.primaryCta}
                  <ArrowRight size={17} />
                </a>
                <a className="glass-btn" href="#campus-3d">
                  Voir le trajet vers chez vous
                </a>
                <a className="text-btn hero-alt-link" href="#eligibility">
                  {content.hero.secondaryCta}
                </a>
              </div>
              <div className="hero-trust">
                <span>
                  <Wifi /> De nos serveurs à votre maison
                </span>
                <span>
                  <Tv /> TV · VOD · Satellite
                </span>
                <span>
                  <Headphones /> Assistance 24h/24 &amp; 7j/7
                </span>
              </div>
            </div>

            <div className="fiber-visual hero-3d-stage" id="hero-switch-stage">
              <Suspense fallback={<div className="scene-3d-fallback" />}>
                <HeroSwitch3D />
              </Suspense>
              {content.hero?.imageUrl && (
                <img className="hero-custom-badge" src={content.hero.imageUrl} alt="Connexion fibre SWEcom" />
              )}
              <div className="fiber-pill glass-pill pill-a">
                <Zap /> Départ depuis nos serveurs fibre
              </div>
              <div className="fiber-pill glass-pill pill-c">
                <ShieldCheck /> Faites défiler jusqu’à votre maison ↓
              </div>
            </div>
          </div>

          <a className="section-conduit-link" href="#fibre" aria-label="Suivre la fibre vers la section suivante">
            <span className="conduit-line" />
            <span className="conduit-node">De nos serveurs vers vos maisons par fibre optique</span>
            <span className="conduit-line" />
          </a>
        </section>

        {/* TECHNOLOGIE & AVANTAGES */}
        {showFibre && (
          <section className="modern-band conduit-band" id="fibre">
            <div className="modern-container fiber-split-grid">
              <div className="open-text-block">
                <span className="kicker">DE NOS SERVEURS JUSQU’À CHEZ VOUS</span>
                <h2 className="modern-h2 cable-text">{content.fibre.title}</h2>
                <p className="modern-lead cable-text">{content.fibre.description}</p>
                <p className="modern-note cable-text">{content.fibre.note}</p>
              </div>
              <div className="fiber-benefits-stack">
                {(content.fibre.benefits || []).map((b: string) => (
                  <div className="fiber-benefit-card" key={b}>
                    <CheckCircle2 size={20} />
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {showAdvantages && (
          <section className="modern-band conduit-band">
            <div className="modern-container">
              <div className="section-title center">
                <span className="kicker">POURQUOI SWEcom ?</span>
                <h2 className="modern-h2 cable-text">
                  Une expérience <em>qui vous connecte.</em>
                </h2>
              </div>
              <div className="modern-card-grid">
                {(content.advantages || []).map((a: any, i: number) => (
                  <article className="modern-feature-card" key={a.title}>
                    <span className="card-step">0{i + 1}</span>
                    <h3>{a.title}</h3>
                    <p>{a.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FORFAITS INTERNET CLASSÉS PAR DÉBIT */}
        {showInternet && (
          <section className="modern-band conduit-band" id="offers">
            <div className="modern-container">
              <div className="section-title center">
                <span className="kicker">CHOISISSEZ VOTRE DÉBIT</span>
                <h2 className="modern-h2 cable-text">
                  Nos forfaits <em>Internet</em>
                </h2>
                <p className="modern-sub cable-text">
                  Des offres par fibre optique illimitée pour chaque usage, classées par débit.
                </p>
              </div>
              <div className="plans-responsive-grid">
                {sortedPlans.map((p) => (
                  <article className={p.featured ? 'public-plan featured' : 'public-plan'} key={p.id}>
                    {p.featured && <span className="plan-badge">Recommandé</span>}
                    <div className="plan-label">{p.name}</div>
                    <div className="plan-number">
                      {p.speed}
                      <small> Mbps</small>
                    </div>
                    <p>{p.description}</p>
                    <div className="price">
                      {Number(p.price).toLocaleString('fr-FR')} <small>FCFA / mois</small>
                    </div>
                    <a
                      href={`${wa}?text=${encodeURIComponent(
                        `Bonjour SWEcom, je souhaite souscrire au forfait ${p.name} (${p.speed} Mbps).`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => trackAction('whatsapp_click', '/offers')}
                    >
                      Choisir ce forfait <ArrowUpRight size={16} />
                    </a>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TV, VOD & SATELLITE */}
        {showTv && (
          <section className="modern-band conduit-band" id="tv">
            <div className="modern-container tv-split-grid">
              <div className="open-text-block">
                <span className="kicker">TÉLÉVISION &amp; DIVERTISSEMENT</span>
                <h2 className="modern-h2 cable-text">
                  La fibre pour naviguer.
                  <br />
                  <em>La TV pour profiter.</em>
                </h2>
                <p className="modern-sub cable-text">
                  TV numérique, catalogue VOD et télévision par satellite sur tout le Cameroun avec les bouquets SWEcom.
                </p>
                <div className="tv-packages-modern">
                  {tv
                    .filter((p) => p.active !== false)
                    .sort((a, b) => Number(a.order ?? a.price ?? 0) - Number(b.order ?? b.price ?? 0))
                    .map((p) => (
                      <div key={p.id}>
                        <span>
                          <b>{p.name}</b>
                          <small>{p.channels}</small>
                        </span>
                        <strong>
                          {Number(p.price).toLocaleString('fr-FR')} <small>FCFA/mois</small>
                        </strong>
                      </div>
                    ))}
                </div>
              </div>
              <div className="tv-art tv-art-static">
                <div className="tv-orbit-ring" />
                <div className="tv-device-art">
                  <Tv size={82} />
                  <b>SWEcom TV &amp; VOD</b>
                  <small>400+ chaînes · Satellite national</small>
                  <div className="tv-layer-chip">HD · Cinéma · Sport</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* COMMENT ÇA MARCHE */}
        <section className="modern-band conduit-band">
          <div className="modern-container">
            <div className="section-title center">
              <span className="kicker">MISE EN SERVICE RAPIDE</span>
              <h2 className="modern-h2 cable-text">
                Comment <em>ça marche{'\u00A0'}?</em>
              </h2>
            </div>
            <div className="modern-card-grid">
              {(content.howItWorks || []).map((v: any, i: number) => (
                <article className="modern-feature-card" key={v.title}>
                  <span className="card-step">0{i + 1}</span>
                  <h3>{v.title}</h3>
                  <p>{v.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* TEST D'ÉLIGIBILITÉ AVEC LOCALISATION GPS OBLIGATOIRE */}
        <section className="modern-band conduit-band" id="eligibility">
          <div className="modern-container eligibility-modern-grid">
            <div className="eligibility-copy open-text-block">
              <span className="kicker">VOTRE QUARTIER EST-IL COUVERT ?</span>
              <h2 className="modern-h2 cable-text">
                La fibre SWEcom
                <br />
                <em>arrive-t-elle chez vous{'\u00A0'}?</em>
              </h2>
              <p className="modern-lead cable-text">
                Indiquez votre localisation GPS exacte. Notre équipe vérifie instantanément la distance au point optique
                le plus proche et organise votre raccordement.
              </p>
              <div className="contact-cards-mini">
                <a className="contact-chip" href={`tel:${String(brand.phone1 || '').replace(/\s+/g, '')}`}>
                  <Phone size={16} /> {brand.phone1}
                </a>
                {brand.phone2 && (
                  <a className="contact-chip" href={`tel:${String(brand.phone2 || '').replace(/\s+/g, '')}`}>
                    <Phone size={16} /> {brand.phone2}
                  </a>
                )}
                {brand.email && (
                  <a className="contact-chip" href={`mailto:${brand.email}`}>
                    <Mail size={16} /> {brand.email}
                  </a>
                )}
                {brand.nocPhone && (
                  <a className="contact-chip pro" href={`tel:${String(brand.nocPhone || '').replace(/\s+/g, '')}`}>
                    <Headphones size={16} /> Pro SWEBiz 24/7 : {brand.nocPhone}
                  </a>
                )}
                <a
                  className="contact-chip"
                  href={wa}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackAction('whatsapp_click', '/eligibility')}
                >
                  <ExternalLink size={16} /> Discuter sur WhatsApp
                </a>
              </div>
            </div>

            <form className="lead-form" onSubmit={submit}>
              {sent ? (
                <div className="success-message">
                  <CheckCircle2 size={42} />
                  <h3>Demande envoyée !</h3>
                  <p>Merci. Notre équipe vous contactera après vérification de votre position GPS et de votre demande.</p>
                </div>
              ) : (
                <>
                  <h3>Vérifier mon éligibilité</h3>
                  <div className="form-row">
                    <label>
                      Nom complet
                      <input
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Votre nom"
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
                        placeholder="Ex. Douala, Yaoundé…"
                      />
                    </label>
                    <label>
                      Quartier
                      <input
                        required
                        value={form.district}
                        onChange={(e) => setForm({ ...form, district: e.target.value })}
                        placeholder="Votre quartier"
                      />
                    </label>
                  </div>
                  <label>
                    Adresse ou point de repère
                    <input
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Rue, lieu connu…"
                    />
                  </label>

                  <div className="gps-gate">
                    <span className="gps-question">
                      Êtes-vous actuellement dans le bâtiment qui doit recevoir la fibre{'\u00A0'}? <em>*</em>
                    </span>
                    <div className="gps-choice-grid" role="radiogroup" aria-label="Présence dans le bâtiment">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={inBuilding === true}
                        className={inBuilding === true ? 'gps-choice active' : 'gps-choice'}
                        onClick={() => chooseInBuilding(true)}
                      >
                        <Crosshair size={16} />
                        <span>Oui, je suis sur place</span>
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={inBuilding === false}
                        className={inBuilding === false ? 'gps-choice active' : 'gps-choice'}
                        onClick={() => chooseInBuilding(false)}
                      >
                        <Navigation size={16} />
                        <span>Non, je n’y suis pas</span>
                      </button>
                    </div>

                    {inBuilding === true && (
                      <div className="gps-status-box">
                        {gpsBusy && <p className="gps-pending">Demande d’autorisation et capture GPS en cours…</p>}
                        {!gpsBusy && gpsCoords && (
                          <div className="gps-ok">
                            <CheckCircle2 size={18} />
                            <div>
                              <b>Position GPS enregistrée</b>
                              <small>
                                {gpsCoords.lat.toFixed(6)}, {gpsCoords.lng.toFixed(6)}
                                {gpsCoords.accuracy ? ` (±${Math.round(gpsCoords.accuracy)} m)` : ''}
                              </small>
                            </div>
                            <button type="button" className="gps-retry-btn" onClick={requestBrowserGps}>
                              Actualiser
                            </button>
                          </div>
                        )}
                        {!gpsBusy && !gpsCoords && (
                          <div className="gps-error-wrap">
                            <p>{gpsError || 'Autorisez la localisation GPS pour valider votre position.'}</p>
                            <button type="button" className="gps-retry-btn" onClick={requestBrowserGps}>
                              Autoriser / Capturer le GPS
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {inBuilding === false && (
                      <div className="gps-maps-box">
                        <div className="gps-maps-head">
                          <span>Localisez le bâtiment sur Google Maps puis collez le lien ci-dessous :</span>
                          <a href="https://maps.google.com" target="_blank" rel="noreferrer">
                            Ouvrir Google Maps <ExternalLink size={13} />
                          </a>
                        </div>
                        <label>
                          Lien Google Maps ou coordonnées GPS du bâtiment *
                          <input
                            required
                            value={googleMapsInput}
                            onChange={(e) => {
                              setGoogleMapsInput(e.target.value);
                              setFormError('');
                            }}
                            placeholder="https://maps.app.goo.gl/... ou 4.0511, 9.7679"
                          />
                        </label>
                        {googleMapsInput.trim() && !validatedMapsUrl && (
                          <small className="gps-inline-warn">
                            Collez un lien Google Maps valide (ex. maps.app.goo.gl / google.com/maps) ou des coordonnées
                            latitude, longitude.
                          </small>
                        )}
                        {validatedMapsUrl && (
                          <small className="gps-inline-ok">
                            <CheckCircle2 size={14} /> Localisation Google Maps validée.
                          </small>
                        )}
                      </div>
                    )}
                  </div>

                  <label>
                    Offre souhaitée
                    <select value={form.offer} onChange={(e) => setForm({ ...form, offer: e.target.value })}>
                      <option value="">Je souhaite être conseillé</option>
                      {sortedPlans.map((p) => (
                        <option key={p.id}>
                          {p.name} — {p.speed} Mbps
                        </option>
                      ))}
                      <option value="SWEBiz Entreprise / Interconnexion">SWEBiz Entreprise / Interconnexion</option>
                      <option value="TV / Satellite">TV / Satellite</option>
                    </select>
                  </label>
                  <label>
                    Message (facultatif)
                    <textarea
                      rows={2}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Précisions utiles…"
                    />
                  </label>
                  {formError && <div className="error-box">{formError}</div>}
                  <button className="orange-btn full" disabled={busy || !locationReady}>
                    {busy ? 'Envoi…' : 'Envoyer ma demande'} <ArrowRight size={17} />
                  </button>
                  {!locationReady && (
                    <small className="gps-required-hint">
                      La localisation GPS ou Google Maps est obligatoire pour envoyer le test.
                    </small>
                  )}
                  <small className="privacy-note">
                    Vos informations servent uniquement à traiter votre demande commerciale.
                  </small>
                </>
              )}
            </form>
          </div>
        </section>

        {/* COUVERTURE & AGENCES */}
        {showAgencies && (
          <section className="modern-band conduit-band" id="agences">
            <div className="modern-container">
              <div className="section-title center">
                <span className="kicker">COUVERTURE &amp; POINTS DE VENTE</span>
                <h2 className="modern-h2 cable-text">
                  Présents près <em>de chez vous.</em>
                </h2>
                <p className="modern-sub cable-text">
                  Réseau fibre actif dans {(coverage.regions || []).join(', ')}.
                </p>
              </div>
              <div className="coverage-pills">
                {(coverage.cities || []).map((c: string) => (
                  <span key={c}>
                    <MapPin size={14} /> {c}
                  </span>
                ))}
              </div>

              <div className="agency-tabs">
                {agencyCities.map((city) => (
                  <button
                    type="button"
                    key={city}
                    className={agencyCity === city ? 'active' : ''}
                    onClick={() => setAgencyCity(city)}
                  >
                    {city}
                  </button>
                ))}
              </div>
              <div className="agency-grid">
                {visibleAgencies.map((ag: any) => (
                  <article className="agency-card" key={`${ag.city}-${ag.name}`}>
                    <small>{ag.city}</small>
                    <h3>{ag.name}</h3>
                    <p>{ag.address}</p>
                    {ag.phone && (
                      <a href={`tel:${String(ag.phone).replace(/\s+/g, '')}`}>
                        <Phone size={14} /> {ag.phone}
                      </a>
                    )}
                  </article>
                ))}
              </div>
              {coverage.note && <p className="modern-note center-note">{coverage.note}</p>}
            </div>
          </section>
        )}

        {showTestimonials && (
          <section className="modern-band conduit-band" id="temoignages">
            <div className="modern-container">
              <div className="section-title center">
                <span className="kicker">ILS NOUS FONT CONFIANCE</span>
                <h2 className="modern-h2 cable-text">
                  La parole à <em>nos clients.</em>
                </h2>
              </div>
              <div className="modern-card-grid">
                {testimonials.map((t) => (
                  <article className="public-testimonial" key={t.id}>
                    {t.photoUrl ? (
                      <img src={t.photoUrl} alt={t.name} />
                    ) : (
                      <div className="testimonial-avatar">{String(t.name || 'C').charAt(0).toUpperCase()}</div>
                    )}
                    <div>
                      <div className="testimonial-stars">
                        {'★'.repeat(Math.max(1, Math.min(5, Number(t.rating) || 5)))}
                      </div>
                      <p>“{t.quote}”</p>
                      <b>{t.name}</b>
                      <small>{t.role}</small>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {showArticles && (
          <section className="modern-band conduit-band" id="actualites">
            <div className="modern-container">
              <div className="section-title center">
                <span className="kicker">CONSEILS &amp; ACTUALITÉS</span>
                <h2 className="modern-h2 cable-text">
                  À découvrir <em>sur notre blog.</em>
                </h2>
              </div>
              <div className="modern-card-grid">
                {articles.map((a) => (
                  <article className="public-article" key={a.id}>
                    {a.coverUrl && <img src={a.coverUrl} alt={a.title} loading="lazy" />}
                    <div className="public-article-body">
                      <small>{a.category || 'Actualités'}</small>
                      <h3>{a.title}</h3>
                      <p>{a.excerpt}</p>
                      {a.slug ? (
                        <Link className="article-read-link" to={`/actualites/${a.slug}`}>
                          Lire l’article <ArrowRight size={15} />
                        </Link>
                      ) : (
                        a.body && (
                          <details>
                            <summary>Lire l’article</summary>
                            <div className="article-full-text">{a.body}</div>
                          </details>
                        )
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {showFaq && (
          <section className="modern-band conduit-band" id="faq">
            <div className="modern-container">
              <div className="section-title center">
                <span className="kicker">BESOIN D'INFORMATIONS ?</span>
                <h2 className="modern-h2 cable-text">
                  Questions <em>fréquentes</em>
                </h2>
              </div>
              <div className="faq-list">
                {(content.faq || []).map((f: any, i: number) => (
                  <div className="faq-item" key={f.question}>
                    <button type="button" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? -1 : i)}>
                      <span>{f.question}</span>
                      <ChevronDown className={faq === i ? 'rotated' : ''} />
                    </button>
                    {faq === i && <p>{f.answer}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TOUT EN BAS : ARRIVÉE DE LA FIBRE DE NOS SERVEURS VERS LA MAISON ET L'ENTREPRISE */}
        <section className="campus-3d-section" id="campus-3d">
          <div className="modern-container">
            <div className="campus-header">
              <div>
                <span className="kicker hero-pill-kicker">
                  <Building2 size={13} /> DE NOS SERVEURS VERS VOS MAISONS &amp; ENTREPRISES
                </span>
                <h2 className="cable-text">
                  La fibre part de nos serveurs et arrive dans <em>votre Maison et votre Entreprise.</em>
                </h2>
                <p className="cable-text">
                  Depuis nos serveurs centraux jusqu’au boîtier d’arrivée, le câble à fibre optique distribue instantanément
                  Internet et le Wi-Fi dans votre maison et votre entreprise.
                </p>
              </div>
              <div className={campusLit ? 'campus-link-badge lit' : 'campus-link-badge'}>
                <span className="rj45-dot" />
                {campusLit ? 'Connexion active · Internet & Wi-Fi actifs chez vous' : 'En attente de branchement · Internet & Wi-Fi coupés'}
              </div>
            </div>

            <div className="campus-viewport-wrap" id="campus-viewport">
              <Suspense fallback={<div className="scene-3d-fallback campus-fallback" />}>
                <RealisticEnterpriseCampus3D alwaysLit={false} />
              </Suspense>
              <div className="campus-hint-bar">
                <span>De nos serveurs vers vos maisons et entreprises en passant par la fibre optique</span>
                <div className="campus-legend">
                  <span>
                    <i className="dot-cyan" /> Fibre &amp; Wi-Fi Maison (SWEHome)
                  </span>
                  <span>
                    <i className="dot-orange" /> Fibre &amp; Bureaux Entreprise (SWEBiz)
                  </span>
                </div>
              </div>
            </div>

            <div className="campus-summary-strip">
              <div>
                <Home size={18} />
                <div>
                  <b>Votre maison connectée (SWEHome)</b>
                  <span>Internet par fibre optique de nos serveurs jusque dans votre salon, avec Wi-Fi partout</span>
                </div>
              </div>
              <div>
                <Building2 size={18} />
                <div>
                  <b>Votre entreprise connectée (SWEBiz)</b>
                  <span>Liaison directe vers nos serveurs pour vos bureaux, équipes et agences jusqu’à 1 Gbps</span>
                </div>
              </div>
              <Link className="orange-btn" to="/entreprises">
                Découvrir SWEBiz Pro <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="public-footer">
        <div className="footer-inner">
          <div>
            <a className="logo footer-logo" href="#home">
              {brand.logoUrl ? (
                <img className="site-logo-image" src={brand.logoUrl} alt={brand.name} />
              ) : (
                <span className="logo-symbol">S</span>
              )}
              <span>
                {brand.name}
                <small>{brand.tagline}</small>
              </span>
            </a>
            <p>
              South West Communication — De nos serveurs vers vos maisons et entreprises par fibre optique, TV
              numérique, VOD &amp; Satellite au Cameroun.
            </p>
            {brand.hours && <span className="footer-meta">{brand.hours}</span>}
            {socialLinks.length > 0 && (
              <div className="footer-socials">
                {socialLinks.map(([network, url]) => (
                  <a key={network} href={String(url)} target="_blank" rel="noreferrer">
                    {network}
                  </a>
                ))}
              </div>
            )}
          </div>
          <div>
            <b>Contact &amp; Support</b>
            <a href={`tel:${String(brand.phone1 || '').replace(/\s+/g, '')}`}>{brand.phone1}</a>
            {brand.phone2 && <a href={`tel:${String(brand.phone2 || '').replace(/\s+/g, '')}`}>{brand.phone2}</a>}
            {brand.email && <a href={`mailto:${brand.email}`}>{brand.email}</a>}
            {brand.nocPhone && (
              <a href={`tel:${String(brand.nocPhone || '').replace(/\s+/g, '')}`}>Pro SWEBiz 24/7 : {brand.nocPhone}</a>
            )}
            <a href={wa} target="_blank" rel="noreferrer" onClick={() => trackAction('whatsapp_click', '/footer')}>
              WhatsApp
            </a>
          </div>
          <div>
            <b>Localisation &amp; Couverture</b>
            <span>{brand.address}</span>
            <span>{brand.city}</span>
            {showAgencies && <a href="#agences">Voir nos agences SWEcom</a>}
            <Link to="/entreprises">Offres Entreprises SWEBiz</Link>
          </div>
        </div>
        <div className="copyright">
          <span>© {new Date().getFullYear()} SWEcom Always. Tous droits réservés.</span>
          <div className="copyright-links">
            <Link to="/mentions-legales">Mentions légales</Link>
            <Link to="/politique-de-confidentialite">Confidentialité</Link>
            <Link to="/admin/login">Administration</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
