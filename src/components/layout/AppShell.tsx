import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardCheck,
  Database,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MonitorCog,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn, initials } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { ConfirmDialog } from '../ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const studentNav: NavGroup[] = [
  { title: 'Overview', items: [{ to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    title: 'My records',
    items: [
      { to: '/app/profile', label: 'Profile', icon: UserRound },
      { to: '/app/academics', label: 'Academic records', icon: BookOpen },
    ],
  },
  {
    title: 'Competency',
    items: [{ to: '/app/assessment', label: 'Competency assessment', icon: ClipboardCheck }],
  },
  {
    title: 'Portfolio',
    items: [
      { to: '/app/projects', label: 'Projects', icon: Wrench },
      { to: '/app/certifications', label: 'Certifications', icon: Award },
      { to: '/app/portfolio', label: 'Resume & portfolio', icon: FileText },
    ],
  },
  {
    title: 'Career direction',
    items: [
      { to: '/app/careers', label: 'Career explorer', icon: BriefcaseBusiness },
      { to: '/app/career-validation', label: 'Career validation', icon: Target },
      { to: '/app/development', label: 'Development plan', icon: Sparkles },
    ],
  },
  { title: 'Help', items: [{ to: '/app/support', label: 'Support', icon: LifeBuoy }] },
];

const adminNav: NavGroup[] = [
  { title: 'Overview', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  { title: 'People', items: [{ to: '/admin/students', label: 'Students', icon: Users }] },
  { title: 'Academic', items: [{ to: '/admin/academics', label: 'Academic management', icon: GraduationCap }] },
  { title: 'Assessment', items: [{ to: '/admin/questionnaires', label: 'Questionnaires', icon: ClipboardCheck }] },
  {
    title: 'Catalogs',
    items: [
      { to: '/admin/competencies', label: 'Competencies', icon: Database },
      { to: '/admin/careers', label: 'Careers', icon: BriefcaseBusiness },
    ],
  },
  {
    title: 'Review',
    items: [
      { to: '/admin/certifications', label: 'Certifications', icon: ShieldCheck },
      { to: '/admin/development', label: 'Development', icon: Sparkles },
    ],
  },
  {
    title: 'Insight',
    items: [
      { to: '/admin/reports', label: 'Reports', icon: ChartNoAxesCombined },
      { to: '/admin/support', label: 'Support', icon: LifeBuoy },
      { to: '/admin/logs', label: 'Activity logs', icon: MonitorCog },
      { to: '/admin/settings', label: 'Settings', icon: Wrench },
    ],
  },
];

export function AppShell({ variant }: { variant: 'student' | 'admin' }) {
  const { user, signOut, runtime } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const groups = variant === 'admin' ? adminNav : studentNav;
  const navItems = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  const current =
    [...navItems]
      .sort((a, b) => b.to.length - a.to.length)
      .find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))) ?? navItems[0];

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
      setSignOutOpen(false);
    }
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
          <GraduationCap className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="font-display text-base font-semibold leading-none tracking-tight text-white">SkillFolio</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-navy-400">
            {variant === 'admin' ? 'Administrator' : 'Student portal'}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6 pt-2" aria-label="Primary navigation">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-navy-500">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition',
                        isActive
                          ? 'bg-white/10 text-white shadow-sm ring-1 ring-white/10'
                          : 'text-navy-300 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        <div className="rounded-lg bg-white/5 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-navy-200">
            {runtime?.mode === 'server' ? <Database className="h-3.5 w-3.5" /> : <MonitorCog className="h-3.5 w-3.5" />}
            {runtime?.mode === 'server' ? 'Server mode' : 'Static demo mode'}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-navy-400">
            {runtime?.mode === 'server'
              ? 'Records are stored in the school SQLite database.'
              : 'Records are stored only in this browser. Demo authentication is not secure.'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-navy-50/70">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy-900 lg:block">{sidebar}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-navy-900 shadow-lift">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-navy-300 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-navy-100 bg-white/90 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-navy-200 p-2 text-navy-600 transition hover:bg-navy-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-semibold text-navy-900 sm:text-base">{current?.label}</p>
              <p className="hidden text-xs text-navy-400 sm:block">
                {variant === 'admin' ? 'SkillFolio administration' : 'Your development record'}
              </p>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              {user?.demo ? (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                  Demo account
                </span>
              ) : null}
              <span className="rounded-full border border-navy-200 bg-navy-50 px-2.5 py-1 text-[11px] font-semibold text-navy-600">
                {runtime?.mode === 'server' ? 'Server' : 'Static'}
              </span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-lg border border-transparent px-1.5 py-1.5 transition hover:border-navy-200 hover:bg-navy-50"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white">
                  {initials(user?.name)}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[9rem] truncate text-xs font-semibold text-navy-900">{user?.name}</span>
                  <span className="block text-[11px] capitalize text-navy-400">{user?.role}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-navy-400" aria-hidden />
              </button>
              {userMenuOpen ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} aria-hidden />
                  <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-navy-100 bg-white shadow-lift" role="menu">
                    <div className="border-b border-navy-50 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-navy-900">{user?.name}</p>
                      <p className="truncate text-xs text-navy-400">{user?.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setSignOutOpen(true);
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                      role="menuitem"
                    >
                      <LogOut className="h-4 w-4" aria-hidden />
                      Sign out
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={signOutOpen}
        title="Sign out of SkillFolio?"
        message="Your saved records stay on this device. You will need to sign in again to continue."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        danger
        loading={signingOut}
        onConfirm={() => void handleSignOut()}
        onCancel={() => setSignOutOpen(false)}
      />
    </div>
  );
}
