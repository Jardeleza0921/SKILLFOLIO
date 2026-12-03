import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Lock, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth, errorMessage } from '../contexts/AuthContext';
import { Alert, Button, Card, Field, Input } from '../components/ui';

export default function LoginPage() {
  const { signIn, demoSignIn, user, loading, runtime } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<'student' | 'admin' | null>(null);

  if (!loading && user) {
    const target = (location.state as { from?: string } | null)?.from;
    navigate(target ?? (user.role === 'admin' ? '/admin' : '/app'), { replace: true });
  }

  const routeFor = (role: string) => (role === 'admin' ? '/admin' : '/app');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const next = await signIn(email.trim(), password);
      navigate(routeFor(next.role), { replace: true });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: 'student' | 'admin') => {
    setError(null);
    setDemoLoading(role);
    try {
      const next = await demoSignIn(role);
      navigate(routeFor(next.role), { replace: true });
    } catch (demoError) {
      setError(errorMessage(demoError));
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-panel p-10 text-white lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(31,174,155,0.22),transparent_45%),radial-gradient(circle_at_90%_80%,rgba(12,145,240,0.22),transparent_50%)]" aria-hidden />
        <Link to="/" className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-teal-300">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-semibold">PROFUMES</span>
        </Link>
        <div className="relative max-w-md">
          <h1 className="font-display text-4xl font-semibold leading-tight">Welcome back to your development record.</h1>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Pick up where you left off: review your academic trend, continue a development activity, or reassess the
            competencies behind your chosen career.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/70">
            {[
              'Your evidence stays categorised and auditable',
              'Career alignment shows its reasoning',
              'Portfolio sections stay private until you share them',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-subtle">
          {runtime?.mode === 'server'
            ? 'Server mode · sessions are issued by the PROFUMES API'
            : 'Static demo mode · records are stored in this browser only'}
        </p>
      </div>

      <div className="flex items-center justify-center bg-canvas-soft/60 px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-ink lg:hidden">
            <ArrowLeft className="h-4 w-4" /> Back to overview
          </Link>
          <Card className="p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-ink">Sign in</h2>
            <p className="mt-1 text-sm text-ink-muted">Use your student or administrator account.</p>

            {error ? (
              <div className="mt-4">
                <Alert tone="danger">{error}</Alert>
              </div>
            ) : null}

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              <Field label="Email address" required>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                  <Input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@institution.edu"
                    className="pl-9"
                  />
                </div>
              </Field>
              <Field label="Password" required>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                  <Input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    className="pl-9"
                  />
                </div>
              </Field>
              <Button type="submit" className="w-full" loading={submitting}>
                Sign in
              </Button>
            </form>

            {runtime?.demoMode ? (
              <div className="mt-6 rounded-xl border border-dashed border-line-strong bg-canvas-soft/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Demo access</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Opens a clearly labelled demonstration account. {runtime.mode === 'static'
                    ? 'Demo records are seeded in this browser and local sign-in is not secure.'
                    : 'Demo mode can be disabled by setting DEMO_MODE=false on the server.'}
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Button variant="secondary" className="flex-1" icon={UserRound} loading={demoLoading === 'student'} onClick={() => void handleDemo('student')}>
                    Student demo
                  </Button>
                  <Button variant="secondary" className="flex-1" icon={ShieldCheck} loading={demoLoading === 'admin'} onClick={() => void handleDemo('admin')}>
                    Admin demo
                  </Button>
                </div>
              </div>
            ) : null}

            <p className="mt-6 text-center text-sm text-ink-muted">
              New student?{' '}
              <Link to="/register" className="font-semibold text-brand-700 hover:underline">
                Create an account
              </Link>
            </p>
            <p className="mt-2 text-center text-xs text-ink-subtle">
              Administrator accounts are provisioned by the institution, not self-registered.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
