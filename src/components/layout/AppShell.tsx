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
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MonitorCog,
  Palette,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn, initials } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { ConfirmDialog } from '../ui';
import { ThemeMenu } from '../ThemeMenu';
import { APP_NAME, APP_SHORT_NAME } from '../../shared/constants';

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
    title: 'Identity',
    items: [
      { to: '/app/profile', label: 'Profile', icon: UserRound },
      { to: '/app/academics', label: 'Academic records', icon: BookOpen },
    ],
  },
  {
    title: 'Evidence',
    items: [
      { to: '/app/assessment', label: 'Competency assessment', icon: ClipboardCheck },
      { to: '/app/projects', label: 'Projects', icon: FolderKanban },
      { to: '/app/certifications', label: 'Credentials', icon: Award },
      { to: '/app/experience', label: 'Experience & awards', icon: Trophy },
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
  {
    title: 'Presentation',
    items: [
      { to: '/app/resume', label: 'Resume builder', icon: FileText },
      { to: '/app/portfolio', label: 'Portfolio & sharing', icon: Palette },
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
      { to: '/admin/certifications', label: 'Credentials & awards', icon: ShieldCheck },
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
    <div className="panel-deep flex h-full flex-col">
      <div className="flex h-[4.5rem] items-center gap-3 px-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 font-display text-sm font-bold tracking-tight text-white shadow-soft ring-1 ring-white/15">
          {APP_SHORT_NAME}
        </span>
        <div>
          <p className="font-display text-sm font-semibold leading-none tracking-[0.14em] text-white">{APP_NAME}</p>
          <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
            {variant === 'admin' ? 'Administration' : 'Student portal'}
          </p>
        </div>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 pb-6 pt-3" aria-label="Primary navigation">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-200',
                        isActive
                          ? 'bg-white/12 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-white/10'
                          : 'text-white/60 hover:bg-white/[0.07] hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            'absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full transition-opacity',
                            isActive ? 'bg-teal-300 opacity-100' : 'opacity-0',
                          )}
                          aria-hidden
                        />
                        <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                        {item.label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-3 py-3">
        <div className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/80">
            {runtime?.mode === 'server' ? <Database className="h-3.5 w-3.5" /> : <MonitorCog className="h-3.5 w-3.5" />}
            {runtime?.mode === 'server' ? 'Server mode' : 'Static demo mode'}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-white/45">
            {runtime?.mode === 'server'
              ? 'Records are stored in the school SQLite database.'
              : 'Records stay in this browser. Demo sign-in is not secure.'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-64 overflow-hidden lg:block">{sidebar}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-panel/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-hidden shadow-lift">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-xl p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur-xl">
          <div className="flex h-[4.5rem] items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-line p-2 text-ink-muted transition hover:bg-canvas-soft lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-semibold text-ink sm:text-base">{current?.label}</p>
              <p className="hidden text-[11px] text-ink-subtle sm:block">
                {variant === 'admin' ? `${APP_NAME} administration` : 'Your development record'}
              </p>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              {user?.demo ? (
                <span className="rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                  Demo account
                </span>
              ) : null}
            </div>

            <ThemeMenu />

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-xl border border-transparent px-1.5 py-1.5 transition hover:border-line hover:bg-canvas-soft"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-strong text-xs font-semibold text-white shadow-soft">
                  {initials(user?.name)}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[9rem] truncate text-xs font-semibold text-ink">{user?.name}</span>
                  <span className="block text-[11px] capitalize text-ink-subtle">{user?.role}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-ink-subtle" aria-hidden />
              </button>
              {userMenuOpen ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} aria-hidden />
                  <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface shadow-lift" role="menu">
                    <div className="border-b border-line px-4 py-3">
                      <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                      <p className="truncate text-xs text-ink-subtle">{user?.email}</p>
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
        title={`Sign out of ${APP_NAME}?`}
        message="Your saved records stay in this data mode. You will need to sign in again to continue."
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
