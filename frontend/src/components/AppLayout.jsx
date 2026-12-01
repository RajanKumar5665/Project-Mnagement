import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  Columns3,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { ROLES, isLead, titleOf } from '../lib/constants';
import RoleTitlePrompt from './RoleTitlePrompt';
import { Avatar, Badge, Button, cx } from './ui';

export const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/members', label: 'Members', icon: Users, roles: ['admin', 'manager'] },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/chat', label: 'Team chat', icon: MessageCircle },
  { to: '/tasks', label: 'Tasks', memberLabel: 'My tasks', icon: CheckSquare },
  { to: '/board', label: 'Board', icon: Columns3, roles: ['admin', 'manager'] },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['admin', 'manager'] },
  { to: '/activity', label: 'Activity', icon: Activity },
];

export const Logo = ({ className }) => (
  <div className={cx('flex items-center gap-2.5', className)}>
    <img src="/favicon.svg" alt="" className="h-8 w-8" />
    <span className="text-lg font-semibold tracking-tight text-slate-900">TaskFlow</span>
  </div>
);

const SidebarContent = ({ onNavigate }) => {
  const { user } = useAuth();
  const { projects } = useWorkspace();
  const items = NAV.filter((n) => !n.roles || n.roles.includes(user?.role));

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <nav className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 py-2">
        <div className="space-y-0.5">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={onNavigate} className={({ isActive }) => cx('nav-link', isActive && 'active')}>
              <item.icon className="h-[18px] w-[18px]" />
              {user?.role === 'member' ? item.memberLabel || item.label : item.label}
            </NavLink>
          ))}
        </div>
        {projects.length > 0 && (
          <div>
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Projects</p>
            <div className="space-y-0.5">
              {projects.slice(0, 8).map((p) => (
                <NavLink
                  key={p._id}
                  to={`/projects/${p._id}`}
                  onClick={onNavigate}
                  className={({ isActive }) => cx('nav-link py-1.5', isActive && 'active')}
                >
                  <span className="ml-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                  <span className="truncate">{p.title}</span>
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </nav>
      <div className="border-t border-slate-200 p-3">
        <NavLink to="/profile" onClick={onNavigate} className={({ isActive }) => cx('nav-link', isActive && 'active')}>
          <UserRound className="h-[18px] w-[18px]" />
          Profile
        </NavLink>
      </div>
    </div>
  );
};

const UserMenu = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-lg p-1 pr-2 transition hover:bg-slate-100">
        <Avatar user={user} size="sm" />
        <span className="hidden text-sm font-medium text-slate-700 md:block">{user?.name?.split(' ')[0]}</span>
        <ChevronDown className="hidden h-4 w-4 text-slate-400 md:block" />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-64 animate-slide-up rounded-xl border border-slate-200 bg-white p-1.5 shadow-pop">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar user={user} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <div className="px-3 pb-2">
            <Badge className={ROLES[user?.role]?.badge}>{titleOf(user)}</Badge>
          </div>
          <div className="my-1 h-px bg-slate-100" />
          <button
            onClick={() => {
              setOpen(false);
              navigate('/profile');
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <UserRound className="h-4 w-4" /> Profile
          </button>
          <button
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
};

const AppLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { newTask } = useWorkspace();
  const { user } = useAuth();
  const lead = isLead(user);
  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef(null);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  // "/" focuses search, "n" opens a new task (when not typing)
  useEffect(() => {
    const onKey = (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
      if (typing || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'n' && lead) {
        e.preventDefault();
        newTask();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [newTask, lead]);

  const search = (e) => {
    e.preventDefault();
    navigate(`/tasks${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
    searchRef.current?.blur();
  };

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85%] animate-slide-up bg-white shadow-pop">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <form onSubmit={search} className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks…"
              className="h-9 w-full rounded-lg border border-transparent bg-slate-100 pl-9 pr-10 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 text-[10px] font-medium text-slate-400 sm:block">
              /
            </kbd>
          </form>
          <div className="ml-auto flex items-center gap-2">
            {lead && (
              <Button size="sm" icon={Plus} onClick={() => newTask()} title="Assign a task (N)">
                <span className="hidden sm:inline">Assign task</span>
              </Button>
            )}
            <UserMenu />
          </div>
        </header>
        {lead && !user.title && <RoleTitlePrompt />}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
