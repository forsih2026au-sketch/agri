import { useEffect, useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AuthUser, UserRole } from '../types';

interface AuthModalProps {
  open: boolean;
  initialPortal: UserRole;
  onClose: () => void;
  onSuccess: (user: AuthUser, token: string) => void;
}

export function AuthModal({ open, initialPortal, onClose, onSuccess }: AuthModalProps) {
  const [portal, setPortal] = useState<UserRole>(initialPortal);
  const [email, setEmail] = useState(
    initialPortal === 'admin' ? 'admin@agrisaathi.demo' : 'customer@agrisaathi.demo'
  );
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPortal(initialPortal);
      setEmail(initialPortal === 'admin' ? 'admin@agrisaathi.demo' : 'customer@agrisaathi.demo');
      setPassword('');
      setError('');
    }
  }, [open, initialPortal]);

  if (!open) return null;

  const switchPortal = (next: UserRole) => {
    setPortal(next);
    setError('');
    setEmail(next === 'admin' ? 'admin@agrisaathi.demo' : 'customer@agrisaathi.demo');
    setPassword('');
  };

  const fillDemo = () => {
    if (portal === 'admin') {
      setEmail('admin@agrisaathi.demo');
      setPassword('saathi2026');
    } else {
      setEmail('customer@agrisaathi.demo');
      setPassword('fresh2026');
    }
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: AuthUser; token: string }>('/api/auth/login', {
        method: 'POST',
        body: { email, password, portal },
      });
      onSuccess(res.user, res.token);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#15803D]">AgriSaathi Access</p>
            <h2 id="auth-modal-title" className="mt-1 font-display text-xl font-bold text-[#14231B]">
              {portal === 'admin' ? 'Operations Admin Sign-In' : 'Customer Sign-In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-lg p-1.5 text-[#56645B] hover:bg-[#F0F2ED]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-[#F0F2ED] p-1">
          <button
            type="button"
            onClick={() => switchPortal('customer')}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              portal === 'customer'
                ? 'bg-white text-[#14231B] shadow-sm'
                : 'text-[#56645B] hover:text-[#14231B]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Customer Portal
          </button>
          <button
            type="button"
            onClick={() => switchPortal('admin')}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              portal === 'admin'
                ? 'bg-white text-[#14231B] shadow-sm'
                : 'text-[#56645B] hover:text-[#14231B]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Portal
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#14231B]">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2.5 text-sm text-[#14231B] focus:border-[#14532D] focus:outline-none"
              placeholder={portal === 'admin' ? 'admin@agrisaathi.demo' : 'customer@agrisaathi.demo'}
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#14231B]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2.5 text-sm text-[#14231B] focus:border-[#14532D] focus:outline-none"
              placeholder="Enter password"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0F3F22] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'Signing in...' : portal === 'admin' ? 'Enter Admin Dashboard' : 'Sign in to Shop'}
          </button>
        </form>

        <div className="mt-5 rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#14231B]">Demonstration Credentials</p>
            <button
              type="button"
              onClick={fillDemo}
              className="text-xs font-medium text-[#14532D] underline-offset-2 hover:underline whitespace-nowrap"
            >
              Auto-fill
            </button>
          </div>
          <p className="mt-1.5 font-mono text-xs text-[#56645B]">
            {portal === 'admin'
              ? 'admin@agrisaathi.demo · saathi2026'
              : 'customer@agrisaathi.demo · fresh2026'}
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#56645B]">
            Simulated demonstration accounts for evaluating Customer &amp; Operations workflows.
          </p>
        </div>
      </div>
    </div>
  );
}
