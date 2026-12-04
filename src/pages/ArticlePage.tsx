import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { listenDoc } from '../lib/data';
import { defaultContent } from '../lib/defaults';

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [brand, setBrand] = useState<any>(defaultContent.brand);
  const [article, setArticle] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = listenDoc('siteContent/main', (v) => {
      if (v?.brand) setBrand({ ...defaultContent.brand, ...v.brand });
    });
    return unsub;
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!db || !slug) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const snap = await getDocs(
          query(collection(db, 'articles'), where('published', '==', true), where('slug', '==', slug), limit(1))
        );
        if (!active) return;
        if (!snap.empty) {
          const d = snap.docs[0];
          const data: any = { id: d.id, ...d.data() };
          setArticle(data);
          document.title = `${data.seoTitle || data.title} | SWEcom Always`;
          const meta = document.querySelector('meta[name="description"]');
          if (meta && (data.seoDescription || data.excerpt)) {
            meta.setAttribute('content', data.seoDescription || data.excerpt);
          }
        } else {
          setArticle(null);
        }
      } catch {
        if (active) setArticle(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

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
        {loading ? (
          <div className="empty-state">Chargement de l’article…</div>
        ) : !article ? (
          <div className="article-not-found">
            <h1>Article introuvable</h1>
            <p>Cet article n’est pas disponible ou n’a pas encore été publié.</p>
            <Link className="orange-btn" to="/">
              Retour à l’accueil <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <article className="article-full-card">
            <span className="kicker">{article.category || 'ACTUALITÉS'}</span>
            <h1>{article.title}</h1>
            {article.excerpt && <p className="article-lead">{article.excerpt}</p>}
            {article.coverUrl && <img className="article-hero-cover" src={article.coverUrl} alt={article.title} />}
            <div className="article-prose">{article.body}</div>
            <div className="article-cta-box">
              <div>
                <b>Envie de passer à la fibre SWEcom ?</b>
                <p>Vérifiez l’éligibilité de votre quartier ou découvrez nos forfaits.</p>
              </div>
              <Link className="orange-btn" to="/#eligibility">
                Tester mon éligibilité <ArrowRight size={16} />
              </Link>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
