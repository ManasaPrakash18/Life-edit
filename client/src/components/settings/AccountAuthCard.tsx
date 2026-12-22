import React from 'react';
import { LogOut, UserCheck } from 'lucide-react';
import { apiRequest } from '../../lib/apiClient';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { Badge, Button, Card } from '../ui';

interface AuthUser {
  id: string;
  displayName: string;
  email: string;
}

export function AccountAuthCard() {
  const pushToast = useLifeEditStore((s) => s.pushToast);
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [mode, setMode] = React.useState<'login' | 'register'>('register');
  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    void apiRequest<{ user: AuthUser }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const path = mode === 'register' ? '/auth/register' : '/auth/login';
      const payload =
        mode === 'register' ? { displayName, email, password } : { email, password };
      const res = await apiRequest<{ user: AuthUser }>(path, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setUser(res.user);
      setPassword('');
      pushToast(`Welcome, ${res.user.displayName}! Cloud account active.`, 'mint');
    } catch (err) {
      pushToast(
        err instanceof Error
          ? err.message
          : 'Connect MONGODB_URI in server/.env to enable cloud accounts.',
        'peach',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await apiRequest('/auth/logout', { method: 'POST' }).catch(() => null);
    setUser(null);
    pushToast('Signed out cleanly.', 'sky');
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4.5 h-4.5 text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Cloud Account (Cross-Device Sync)
          </h2>
        </div>
        <Badge tone={user ? 'mint' : 'cream'}>{user ? 'Signed in' : 'Local browser mode'}</Badge>
      </div>

      {user ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[var(--ink)] tone-mint p-3.5">
          <div>
            <p className="text-sm font-bold">{user.displayName}</p>
            <p className="text-xs opacity-85">{user.email}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="inline-flex rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface-muted)] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'register' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'login' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Sign In
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-2.5">
            {mode === 'register' && (
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-medium"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-medium"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (8+ chars)"
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-medium"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-[var(--text-muted)]">
              Uses <code>httpOnly</code> JWT cookies + <code>bcryptjs</code>. Requires{' '}
              <code>MONGODB_URI</code>.
            </p>
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'register' ? 'Create Account' : 'Sign In'}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
