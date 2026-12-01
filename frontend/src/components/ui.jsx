import { useEffect, useRef } from 'react';
import { Loader2, X } from 'lucide-react';

export const cx = (...classes) => classes.filter(Boolean).join(' ');

const BUTTON_VARIANTS = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 shadow-sm',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
  'danger-ghost': 'text-rose-600 hover:bg-rose-50',
};
const BUTTON_SIZES = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-base gap-2',
  icon: 'h-9 w-9',
  'icon-sm': 'h-8 w-8',
};

export const Button = ({ variant = 'primary', size = 'md', loading, icon: Icon, className, children, disabled, ...props }) => (
  <button
    className={cx(
      'inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-60',
      BUTTON_VARIANTS[variant],
      BUTTON_SIZES[size],
      className
    )}
    disabled={disabled || loading}
    {...props}
  >
    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon && <Icon className="h-4 w-4" />}
    {children}
  </button>
);

export const Field = ({ label, hint, error, children, className }) => (
  <div className={className}>
    {label && <label className="label">{label}</label>}
    {children}
    {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>
);

export const Input = ({ className, ...props }) => <input className={cx('input', className)} {...props} />;
export const Textarea = ({ className, ...props }) => <textarea className={cx('input min-h-[90px] resize-y', className)} {...props} />;
export const Select = ({ className, children, ...props }) => (
  <select className={cx('input pr-8', className)} {...props}>
    {children}
  </select>
);

export const Badge = ({ className, children, dot }) => (
  <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', className)}>
    {dot && <span className={cx('h-1.5 w-1.5 rounded-full', dot)} />}
    {children}
  </span>
);

const AVATAR_COLORS = ['bg-indigo-500', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-violet-500', 'bg-teal-500', 'bg-pink-500'];
export const initials = (name = '?') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
const colorFor = (key = '') => AVATAR_COLORS[[...key].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

export const Avatar = ({ user, size = 'md', className }) => {
  const sizes = { xs: 'h-6 w-6 text-[10px]', sm: 'h-7 w-7 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-base', xl: 'h-16 w-16 text-xl' };
  return (
    <span
      title={user?.name}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white', sizes[size], colorFor(user?.email || user?.name), className)}
    >
      {initials(user?.name)}
    </span>
  );
};

export const AvatarStack = ({ users = [], max = 4 }) => (
  <div className="flex -space-x-2">
    {users.slice(0, max).map((u) => (
      <Avatar key={u._id} user={u} size="sm" className="ring-2 ring-white" />
    ))}
    {users.length > max && (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600 ring-2 ring-white">
        +{users.length - max}
      </span>
    )}
  </div>
);

export const Card = ({ className, children, ...props }) => (
  <div className={cx('card', className)} {...props}>
    {children}
  </div>
);

export const Spinner = ({ className }) => <Loader2 className={cx('h-5 w-5 animate-spin text-indigo-600', className)} />;

export const PageLoader = () => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <Spinner className="h-8 w-8" />
  </div>
);

export const Skeleton = ({ className }) => <div className={cx('animate-pulse rounded-lg bg-slate-200/70', className)} />;

export const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div className={cx('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
    {Icon && (
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50">
        <Icon className="h-6 w-6 text-indigo-600" />
      </div>
    )}
    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ProgressBar = ({ value = 0, color = '#4f46e5', className }) => (
  <div className={cx('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
  </div>
);

export const PageHeader = ({ title, description, actions }) => (
  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="inline-flex rounded-lg bg-slate-100 p-1">
    {tabs.map((t) => (
      <button
        key={t.value}
        onClick={() => onChange(t.value)}
        className={cx(
          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition',
          value === t.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
        )}
      >
        {t.icon && <t.icon className="h-4 w-4" />}
        {t.label}
        {t.count !== undefined && <span className="text-xs text-slate-400">{t.count}</span>}
      </button>
    ))}
  </div>
);

const useEscape = (open, onClose) => {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && ref.current?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);
};

export const Modal = ({ open, onClose, title, description, children, footer, size = 'md' }) => {
  useEscape(open, onClose);
  if (!open) return null;
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" className={cx('relative flex max-h-[92vh] w-full animate-slide-up flex-col rounded-t-2xl bg-white shadow-pop sm:rounded-2xl', widths[size])}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="scrollbar-thin overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
};

export const Drawer = ({ open, onClose, children, width = 'max-w-xl' }) => {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/30" onClick={onClose} />
      <div className={cx('relative flex h-full w-full animate-slide-in-right flex-col bg-white shadow-pop', width)}>{children}</div>
    </div>
  );
};

export const ConfirmDialog = ({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, loading }) => (
  <Modal
    open={open}
    onClose={onCancel}
    title={title}
    size="sm"
    footer={
      <>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </>
    }
  >
    <p className="text-sm text-slate-600">{message}</p>
  </Modal>
);

export const StatCard = ({ icon: Icon, label, value, hint, tone = 'indigo' }) => {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon && (
          <span className={cx('flex h-9 w-9 items-center justify-center rounded-lg', tones[tone])}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  );
};
