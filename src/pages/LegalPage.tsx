import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { listenDoc } from '../lib/data';
import { defaultContent } from '../lib/defaults';

export default function LegalPage({ mode }: { mode: 'legal' | 'privacy' }) {
  const [brand, setBrand] = useState<any>(defaultContent.brand);

  useEffect(() => {
    document.title =
      mode === 'legal'
        ? 'Mentions légales | SWEcom Always'
        : 'Politique de confidentialité | SWEcom Always';
    return listenDoc('siteContent/main', (v) => {
      if (v?.brand) setBrand({ ...defaultContent.brand, ...v.brand });
    });
  }, [mode]);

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

      <main className="article-page-main">
        <article className="article-full-card">
          <span className="kicker">{mode === 'legal' ? 'INFORMATIONS LÉGALES' : 'PROTECTION DES DONNÉES'}</span>
          <h1>{mode === 'legal' ? 'Mentions légales' : 'Politique de confidentialité'}</h1>

          {mode === 'legal' ? (
            <div className="legal-sections">
              <section>
                <h3>Éditeur du site</h3>
                <p>
                  <b>SWECOM (South West Communication SARL)</b> — Opérateur de communications électroniques, Internet par
                  fibre optique FTTx, télévision numérique, VOD et services par satellite au Cameroun.
                </p>
                <p>
                  <b>Siège social :</b> {brand.address || 'Kotto (Fin goudron Mbangue), Douala'}
                </p>
                <p>
                  <b>Service client :</b> {brand.phone1} / {brand.phone2} — {brand.email || 'callcenter@swecom.cm'}
                </p>
                <p>
                  <b>Support Entreprises (SWEBiz / NOC 24/7) :</b> {brand.nocPhone || '+237 654 96 30 47'} —{' '}
                  {brand.nocEmail || 'noc@swecom.cm'}
                </p>
              </section>
              <section>
                <h3>Propriété intellectuelle</h3>
                <p>
                  L’ensemble des marques, logos (SWEcom Always, SWEHome, SWEBiz), textes, visuels et éléments graphiques
                  présents sur ce site sont la propriété exclusive de SWECOM. Toute reproduction ou utilisation sans
                  autorisation préalable est interdite.
                </p>
              </section>
              <section>
                <h3>Conditions d’abonnement et couverture</h3>
                <p>
                  Les débits, délais de raccordement et frais d’installation (incluant l’équipement selon les offres) sont
                  confirmés lors de l’étude d’éligibilité technique de votre adresse et selon la distance au point de
                  raccordement optique.
                </p>
              </section>
            </div>
          ) : (
            <div className="legal-sections">
              <section>
                <h3>Données collectées</h3>
                <p>
                  Les formulaires d’éligibilité et de demande SWEBiz collectent uniquement les informations nécessaires au
                  traitement de votre demande commerciale : nom complet, numéro de téléphone, ville, quartier, adresse/repère,
                  offre souhaitée et message éventuel.
                </p>
              </section>
              <section>
                <h3>Finalité et conservation</h3>
                <p>
                  Vos coordonnées sont utilisées exclusivement par les équipes commerciales et techniques de SWECOM pour
                  vérifier la couverture fibre de votre zone, vous conseiller et planifier votre raccordement. Elles ne
                  sont ni vendues ni cédées à des tiers.
                </p>
              </section>
              <section>
                <h3>Sécurité et mesures techniques</h3>
                <p>
                  Les échanges sont chiffrés (HTTPS) et stockés de façon sécurisée. Les accès d’administration sont
                  strictement cloisonnés par rôles (Super Admin, Administrateur, Éditeur, Commercial).
                </p>
              </section>
              <section>
                <h3>Vos droits</h3>
                <p>
                  Pour consulter, rectifier ou demander la suppression de vos données personnelles, contactez notre
                  service client à <b>{brand.email || 'callcenter@swecom.cm'}</b> ou au <b>{brand.phone1}</b>.
                </p>
              </section>
            </div>
          )}
        </article>
      </main>
    </div>
  );
}
