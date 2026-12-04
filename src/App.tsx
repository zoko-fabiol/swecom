import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PublicSite from './pages/PublicSite';
import BusinessPage from './pages/BusinessPage';
import ArticlePage from './pages/ArticlePage';
import LegalPage from './pages/LegalPage';
import AdminLayout from './pages/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ContentEditor from './pages/ContentEditor';
import OffersManager from './pages/OffersManager';
import LeadsManager from './pages/LeadsManager';
import SettingsPage from './pages/SettingsPage';
import MediaManager from './pages/MediaManager';
import ArticlesManager from './pages/ArticlesManager';
import TestimonialsManager from './pages/TestimonialsManager';
import UsersManager from './pages/UsersManager';
import AuditManager from './pages/AuditManager';
import Protected from './components/Protected';
import { trackPage } from './lib/data';

const guard = (permission: any, element: ReactNode) => (
  <Protected permission={permission}>{element}</Protected>
);

export default function App() {
  const loc = useLocation();
  useEffect(() => {
    if (!loc.pathname.startsWith('/admin')) trackPage(loc.pathname);
  }, [loc.pathname]);

  return (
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
  );
}
