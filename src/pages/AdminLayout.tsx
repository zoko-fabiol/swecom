import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FileText,
  Globe,
  History,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Newspaper,
  Settings,
  ShieldCheck,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { AuthProvider, useAuth } from '../components/AuthProvider';
import Protected from '../components/Protected';

function Shell() {
  const { user, role, can } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const nav = useNavigate();

  const logout = async () => {
    if (auth) await signOut(auth);
    nav('/admin/login');
  };

  const links = [
    ['/admin', 'Tableau de bord', LayoutDashboard, 'dashboard.view'],
    ['/admin/content', 'Contenu du site', FileText, 'content.manage'],
    ['/admin/offers', 'Offres & tarifs', Tags, 'offers.manage'],
    ['/admin/leads', 'Prospects', Users, 'leads.manage'],
    ['/admin/media', 'Médiathèque', Image, 'media.manage'],
    ['/admin/articles', 'Articles', Newspaper, 'articles.manage'],
    ['/admin/testimonials', 'Témoignages', MessageSquareQuote, 'testimonials.manage'],
    ['/admin/users', 'Utilisateurs & rôles', ShieldCheck, 'users.manage'],
    ['/admin/audit', 'Journal d’activité', History, 'audit.view'],
    ['/admin/settings', 'Paramètres', Settings, 'settings.manage'],
  ] as const;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand-row">
          <div className="admin-brand">
            SWEcom <span>ADMIN</span>
          </div>
          <button
            type="button"
            className="admin-mobile-toggle"
            aria-label={navOpen ? 'Fermer le menu admin' : 'Ouvrir le menu admin'}
            aria-expanded={navOpen}
            onClick={() => setNavOpen(!navOpen)}
          >
            {navOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
        <div className="admin-user">
          <div className="avatar">{user?.email?.[0]?.toUpperCase() || 'A'}</div>
          <div>
            <b>
              {role === 'super_admin'
                ? 'Super Administrateur'
                : role === 'editor'
                  ? 'Éditeur'
                  : role === 'sales'
                    ? 'Commercial'
                    : 'Administrateur'}
            </b>
            <small>{user?.email}</small>
          </div>
        </div>
        <nav className={navOpen ? 'open' : ''}>
          {links
            .filter(([, , , permission]) => can(permission as any))
            .map(([to, label, Icon]) => (
              <NavLink end={to === '/admin'} to={to} key={to} onClick={() => setNavOpen(false)}>
                <Icon /> {label}
              </NavLink>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <a href="/" target="_blank" rel="noreferrer">
            <Globe /> Voir le site
          </a>
          <button type="button" onClick={logout}>
            <LogOut /> Déconnexion
          </button>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="kicker">SWEcom ALWAYS</span>
            <h1>Centre de pilotage</h1>
          </div>
          <a href="/" target="_blank" rel="noreferrer" className="view-site">
            Voir le site <Globe size={15} />
          </a>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <AuthProvider>
      <Protected>
        <Shell />
      </Protected>
    </AuthProvider>
  );
}
