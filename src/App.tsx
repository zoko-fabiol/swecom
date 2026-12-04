import { lazy, Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PublicSite from './pages/PublicSite';
import Protected from './components/Protected';
import { trackPage } from './lib/data';

const BusinessPage = lazy(() => import('./pages/BusinessPage'));
const ArticlePage = lazy(() => import('./pages/ArticlePage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const AdminLayout = lazy(() => import('./pages/AdminLayout'));
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ContentEditor = lazy(() => import('./pages/ContentEditor'));
const OffersManager = lazy(() => import('./pages/OffersManager'));
const LeadsManager = lazy(() => import('./pages/LeadsManager'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const MediaManager = lazy(() => import('./pages/MediaManager'));
const ArticlesManager = lazy(() => import('./pages/ArticlesManager'));
const TestimonialsManager = lazy(() => import('./pages/TestimonialsManager'));
const UsersManager = lazy(() => import('./pages/UsersManager'));
const AuditManager = lazy(() => import('./pages/AuditManager'));

const guard = (permission: any, element: ReactNode) => (
  <Protected permission={permission}>{element}</Protected>
);

export default function App() {
  const loc = useLocation();
  useEffect(() => {
    if (!loc.pathname.startsWith('/admin')) trackPage(loc.pathname);
  }, [loc.pathname]);

  return (
    <Suspense fallback={<div className="center-screen">Chargement…</div>}>
      <Routes>
        <Route path="/" element={<PublicSite />} />
        <Route path="/entreprises" element={<BusinessPage />} />
        <Route path="/actualites/:slug" element={<ArticlePage />} />
        <Route path="/mentions-legales" element={<LegalPage mode="legal" />} />
        <Route path="/politique-de-confidentialite" element={<LegalPage mode="privacy" />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={guard('dashboard.view', <Dashboard />)} />
          <Route path="content" element={guard('content.manage', <ContentEditor />)} />
          <Route path="offers" element={guard('offers.manage', <OffersManager />)} />
          <Route path="leads" element={guard('leads.manage', <LeadsManager />)} />
          <Route path="media" element={guard('media.manage', <MediaManager />)} />
          <Route path="articles" element={guard('articles.manage', <ArticlesManager />)} />
          <Route path="testimonials" element={guard('testimonials.manage', <TestimonialsManager />)} />
          <Route path="users" element={guard('users.manage', <UsersManager />)} />
          <Route path="audit" element={guard('audit.view', <AuditManager />)} />
          <Route path="settings" element={guard('settings.manage', <SettingsPage />)} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
