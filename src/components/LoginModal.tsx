import { useState, type FormEvent } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import type { UserRole, UserSession } from '../types/network';
import { validateLoginInputs } from '../utils/security';

interface LoginModalProps {
  onLogin: (session: UserSession) => void;
}

export function LoginModal({ onLogin }: LoginModalProps) {
  const [username, setUsername] = useState('netadmin');
  const [password, setPassword] = useState('cisco123');
  const [role, setRole] = useState<UserRole>('admin');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateLoginInputs(username, password);
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid credentials.');
      return;
    }
    setError(null);
    onLogin({ username: username.trim(), role });
  };

  return (
    <div className="login-backdrop">
      <div className="login-card" role="dialog" aria-labelledby="login-title">
        <div className="login-header">
          <ShieldCheck size={28} className="accent-icon" />
          <div>
            <h1 id="login-title">Cisco NetHealth Console</h1>
            <p className="muted-text">Simulated RBAC &amp; Input Validation Demo</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <label htmlFor="username-input">
            Username
            <input
              id="username-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label htmlFor="password-input">
            Password
            <input
              id="password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <fieldset className="role-fieldset">
            <legend>Select Role</legend>
            <label className="radio-label">
              <input
                type="radio"
                name="role"
                value="admin"
                checked={role === 'admin'}
                onChange={() => setRole('admin')}
              />
              <span>Admin (Full IP/MAC visibility &amp; triage actions)</span>
            </label>
            <label className="radio-label">
              <input
                type="radio"
                name="role"
                value="viewer"
                checked={role === 'viewer'}
                onChange={() => setRole('viewer')}
              />
              <span>Viewer (Read-only, masked IPs/MACs)</span>
            </label>
          </fieldset>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary">
            <Lock size={16} />
            Sign In to Console
          </button>

          <p className="security-note">
            Client-side role checks are for UX demonstration only. Production RBAC must be enforced server-side.
          </p>
        </form>
      </div>
    </div>
  );
}
