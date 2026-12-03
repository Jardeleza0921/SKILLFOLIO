import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileText,
  GraduationCap,
  MonitorCog,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Badge, Button } from '../components/ui';
import { APP_TAGLINE, DISCLAIMER } from '../shared/constants';

const features = [
  {
    icon: BookOpen,
    title: 'Academic record',
    text: 'Unit-weighted semester and cumulative averages from your real grade records, with unverified entries kept separate.',
  },
  {
    icon: ClipboardCheck,
    title: 'Competency assessment',
    text: 'A ten-domain IT diagnostic that reports demonstrated levels per domain and explains every score.',
  },
  {
    icon: Wrench,
    title: 'Evidence, not claims',
    text: 'Projects, certifications and administrator verification are recorded as distinct evidence categories.',
  },
  {
    icon: Target,
    title: 'Career validation',
    text: 'See how your evidenced competencies align with a chosen IT career, with gaps and next steps spelled out.',
  },
  {
    icon: Sparkles,
    title: 'Development plan',
    text: 'A tiered plan built from your actual gaps. Progress is only credited when improvement is demonstrated.',
  },
  {
    icon: FileText,
    title: 'Portfolio & resume',
    text: 'Turn your record into a professional portfolio and printable resume, with private sections by default.',
  },
];

const journey = [
  'Create your profile',
  'Record academic results',
  'Take the competency diagnostic',
  'Document projects and certifications',
  'Explore IT careers',
  'Validate your chosen direction',
  'Work through your development plan',
  'Reassess and update your portfolio',
];

export default function LandingPage() {
  const { user, runtime } = useAuth();

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-teal-300">
              <GraduationCap className="h-5 w-5" aria-hidden />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-navy-900">SkillFolio</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-navy-600 md:flex" aria-label="Site">
            <a href="#features" className="transition hover:text-navy-900">Platform</a>
            <a href="#journey" className="transition hover:text-navy-900">Student journey</a>
            <a href="#modes" className="transition hover:text-navy-900">Deployment modes</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/app'}>
                <Button size="sm" icon={ArrowRight}>Open my portal</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block">
                  <Button size="sm" variant="ghost">Sign in</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Create account</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(31,174,155,0.22),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(12,145,240,0.25),transparent_50%)]" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-teal-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              IT student development platform
            </span>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your IT journey,
              <span className="block text-teal-300">recorded and validated.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-200">
              {APP_TAGLINE} SkillFolio brings your grades, demonstrated technical competencies, projects,
              certifications and career direction into one explainable development record.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register">
                <Button size="lg" variant="teal" icon={ArrowRight}>Start your folio</Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="secondary" className="border-white/20 bg-white/10 text-white hover:bg-white/20">
                  Explore the demo
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-navy-300">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-teal-400" /> No paid AI service required</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-teal-400" /> Explainable scoring</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-teal-400" /> Private by default</span>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
              <div className="rounded-xl bg-white p-5 text-navy-900 shadow-lift">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-navy-400">Career validation</p>
                    <p className="mt-1 font-display text-lg font-semibold">Full-Stack Developer</p>
                  </div>
                  <Badge tone="success">Good alignment</Badge>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-navy-50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-navy-400">Alignment</p>
                    <p className="mt-1 font-display text-2xl font-semibold text-teal-600">78%</p>
                  </div>
                  <div className="rounded-lg bg-navy-50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-navy-400">Readiness</p>
                    <p className="mt-1 font-display text-2xl font-semibold text-navy-900">6 / 8</p>
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    { label: 'Web Development', value: 86, tone: 'bg-teal-500' },
                    { label: 'Software Development', value: 62, tone: 'bg-amber-500' },
                    { label: 'Cloud Computing', value: 38, tone: 'bg-rose-400' },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex items-center justify-between text-xs font-medium text-navy-600">
                        <span>{item.label}</span>
                        <span>{item.value}%</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-navy-100">
                        <div className={`h-full rounded-full ${item.tone}`} style={{ width: `${item.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-4 border-t border-navy-100 pt-3 text-[11px] leading-relaxed text-navy-400">
                  Competency alignment carries the greatest weight. Grades support the result; they never decide it.
                </p>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden rounded-xl border border-white/10 bg-navy-900/90 px-4 py-3 text-xs text-navy-200 shadow-lift sm:block">
              <p className="flex items-center gap-2 font-semibold text-white"><BarChart3 className="h-4 w-4 text-teal-300" /> 10 competency domains</p>
              <p className="mt-1 text-navy-300">Assessment + project + certification evidence</p>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">What SkillFolio does</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-navy-900">
            One record that connects performance, evidence and direction
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-navy-500">
            Every module feeds the same student development profile. Nothing is decorative, and no score appears without an explanation.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-xl border border-navy-100 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-teal-300">
                <feature.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold text-navy-900">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-navy-500">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="journey" className="border-y border-navy-100 bg-navy-50/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">The student journey</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-navy-900">From first semester to first offer</h2>
              <p className="mt-3 text-sm leading-relaxed text-navy-500">
                Students can revisit any step. The plan updates as evidence and demonstrated competency change — it never
                locks anyone into a career because an algorithm ranked it highest.
              </p>
              <div className="mt-6 rounded-xl border border-navy-100 bg-white p-4 text-sm text-navy-600 shadow-card">
                <p className="flex items-start gap-2">
                  <BriefcaseBusiness className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <span>Career guidance is explainable and advisory. You keep the final choice.</span>
                </p>
              </div>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {journey.map((step, index) => (
                <li key={step} className="flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <span className="pt-1 text-sm font-medium text-navy-700">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="modes" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-card">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <MonitorCog className="h-5 w-5" aria-hidden />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold text-navy-900">Static mode</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-500">
              For GitHub Pages. Runs entirely in your browser with hash routing and local demo records. Accounts exist only
              on this device: nothing is shared, and the sign-in is demonstration-only, not real security.
            </p>
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              Current deployment: {runtime?.mode === 'server' ? 'server mode' : 'static demo mode'}
            </p>
          </div>
          <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-card">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Database className="h-5 w-5" aria-hidden />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold text-navy-900">Server mode</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-500">
              For a school-hosted deployment. Node.js API, normalised SQLite database, scrypt password hashing, server-side
              authorisation, shared accounts and audited administrator actions.
            </p>
            <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
              Administrators are provisioned with <code className="font-mono">npm run provision:admin</code>, never by public registration.
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-4xl text-xs leading-relaxed text-navy-400">{DISCLAIMER}</p>
      </section>

      <footer className="border-t border-navy-100 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-navy-400 sm:px-6">
          <span className="flex items-center gap-2 font-display text-sm font-semibold text-navy-700">
            <Award className="h-4 w-4 text-teal-600" /> SkillFolio
          </span>
          <span>IT student academic and competency profiling, portfolio development and career-path validation.</span>
          <span>Demo data is labelled as demo throughout the application.</span>
        </div>
      </footer>
    </div>
  );
}
