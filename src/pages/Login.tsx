import { useState } from 'react';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { Link, useNavigate } from 'react-router-dom';
import { auth, firebaseConfigured } from '../lib/firebase';
import { resolveAdminRole } from '../lib/adminBootstrap';
import { useAuth } from '../components/AuthProvider';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const { refreshClaims } = useAuth();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setError('Firebase n’est pas configuré.');
      return;
    }
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const role = await resolveAdminRole(cred.user, { allowBootstrap: true });
      if (!role) {
        await auth.signOut();
        throw new Error('Ce compte ne possède pas de rôle autorisé dans l’administration.');
      }
      await refreshClaims();
      nav('/admin');
    } catch (err: any) {
      setError(err.message || 'Connexion impossible.');
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    if (!auth) return;
    if (!email.trim()) {
      setError('Saisissez votre adresse e-mail ci-dessus pour recevoir le lien de réinitialisation.');
      return;
    }
    setError('');
    setInfo('');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo('E-mail de réinitialisation envoyé (vérifiez aussi vos spams).');
    } catch (err: any) {
      setError(err.message || 'Impossible d’envoyer l’e-mail de réinitialisation.');
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <Link to="/" className="back-link">
          ← Retour au site
        </Link>
        <div className="admin-logo">
          SWEcom <span>Always</span>
        </div>
        <span className="kicker">ESPACE SÉCURISÉ</span>
        <h1>Administration</h1>
        <p>Connectez-vous pour gérer le site SWEcom.</p>
        {!firebaseConfigured && <div className="notice">Firebase doit être configuré dans le fichier .env.local.</div>}
        {error && <div className="error-box">{error}</div>}
        {info && <div className="success-box">{info}</div>}
        <label htmlFor="admin-email">
          Adresse e-mail
          <input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@swecom.cm"
          />
        </label>
        <label htmlFor="admin-password">
          Mot de passe
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Votre mot de passe"
          />
        </label>
        <button type="submit" className="admin-primary" disabled={busy || !firebaseConfigured}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
        <button type="button" className="login-reset-link" disabled={!firebaseConfigured} onClick={resetPassword}>
          Mot de passe oublié ?
        </button>
        <small>
          Le premier compte Firebase qui se connecte devient automatiquement Super Administrateur. Les accès suivants
          sont gérés depuis l’administration.
        </small>
      </form>
    </div>
  );
}
