import { format, formatDistanceToNow, isPast, isToday, isTomorrow, differenceInCalendarDays } from 'date-fns';

export const TASK_STATUS = {
  pending: { label: 'To do', badge: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-400', color: '#94a3b8' },
  'in-progress': { label: 'In progress', badge: 'bg-blue-50 text-blue-700 ring-blue-200', dot: 'bg-blue-500', color: '#3b82f6' },
  review: { label: 'In review', badge: 'bg-violet-50 text-violet-700 ring-violet-200', dot: 'bg-violet-500', color: '#8b5cf6' },
  done: { label: 'Done', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500', color: '#10b981' },
};
export const TASK_STATUS_ORDER = ['pending', 'in-progress', 'review', 'done'];

export const PRIORITY = {
  low: { label: 'Low', badge: 'bg-slate-50 text-slate-600 ring-slate-200', color: '#94a3b8' },
  medium: { label: 'Medium', badge: 'bg-amber-50 text-amber-700 ring-amber-200', color: '#f59e0b' },
  high: { label: 'High', badge: 'bg-rose-50 text-rose-700 ring-rose-200', color: '#e11d48' },
};
export const PRIORITY_ORDER = ['high', 'medium', 'low'];

export const PROJECT_STATUS = {
  'not started': { label: 'Not started', badge: 'bg-slate-100 text-slate-700 ring-slate-200' },
  'in progress': { label: 'In progress', badge: 'bg-blue-50 text-blue-700 ring-blue-200' },
  completed: { label: 'Completed', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
};

export const ROLES = {
  admin: { label: 'Admin', badge: 'bg-violet-50 text-violet-700 ring-violet-200' },
  manager: { label: 'Team leader', badge: 'bg-sky-50 text-sky-700 ring-sky-200' },
  member: { label: 'Member', badge: 'bg-slate-100 text-slate-700 ring-slate-200' },
};

export const PROJECT_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#14b8a6'];

export const fmtDate = (d, pattern = 'MMM d, yyyy') => (d ? format(new Date(d), pattern) : '—');
export const fromNow = (d) => (d ? formatDistanceToNow(new Date(d), { addSuffix: true }) : '');
export const toInputDate = (d) => (d ? format(new Date(d), 'yyyy-MM-dd') : '');

export const isOverdue = (task) => !!task.deadline && task.status !== 'done' && isPast(new Date(task.deadline)) && !isToday(new Date(task.deadline));

// Human label + tone for a due date ("Due today", "3 days overdue", ...)
export const dueInfo = (task) => {
  if (!task.deadline) return null;
  const d = new Date(task.deadline);
  if (task.status === 'done') return { text: fmtDate(d, 'MMM d'), tone: 'text-slate-500' };
  const diff = differenceInCalendarDays(d, new Date());
  if (diff < 0) return { text: `${-diff}d overdue`, tone: 'text-rose-600 font-medium' };
  if (isToday(d)) return { text: 'Due today', tone: 'text-amber-600 font-medium' };
  if (isTomorrow(d)) return { text: 'Due tomorrow', tone: 'text-amber-600' };
  if (diff <= 7) return { text: `Due in ${diff}d`, tone: 'text-slate-600' };
  return { text: fmtDate(d, 'MMM d'), tone: 'text-slate-500' };
};

export const progressOf = (stats) => (stats?.total ? Math.round((stats.done / stats.total) * 100) : 0);

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

// Mirrors backend rules in backend/utils/access.js
const idOf = (v) => v?._id ?? v;
export const isProjectOwner = (project, user) => idOf(project?.createdBy) === user?._id;
export const canManageProject = (project, user) =>
  user?.role === 'admin' ||
  isProjectOwner(project, user) ||
  (user?.role === 'manager' && (project?.members || []).some((m) => idOf(m) === user._id));
// Team leaders (managers) and admins create projects, add members, assign and review work
export const isLead = (user) => user?.role === 'admin' || user?.role === 'manager';
// Mirrors canReviewTask in backend/utils/access.js (backend has the final say)
export const canReviewTask = (task, user) => isLead(user) && (user.role === 'admin' || idOf(task?.createdBy) === user._id || user.role === 'manager');

export const canDeleteProject = (project, user) => user?.role === 'admin' || isProjectOwner(project, user);

// What to call someone: a leader's own title ("Pod Leader"), otherwise their role
export const titleOf = (user) => (user?.role !== 'member' && user?.title) || ROLES[user?.role]?.label || '';
