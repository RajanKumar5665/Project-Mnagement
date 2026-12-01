import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Field, Input } from '../components/ui';
import { Logo } from '../components/AppLayout';
import RoleTitlePicker from '../components/RoleTitlePicker';

const PasswordInput = (props) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} className="pr-10" {...props} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
};

const AuthPage = ({ mode }) => {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', title: 'Team Leader' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!isLogin && !form.name.trim()) e.name = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Please enter a valid email';
    if (!form.password) e.password = 'Please enter your password';
    else if (!isLogin && form.password.length < 6) e.password = 'Use at least 6 characters';
    if (!isLogin && form.confirm !== form.password) e.confirm = "Passwords don't match";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const user = isLogin
        ? await login({ email: form.email.trim(), password: form.password })
        : await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, title: form.title.trim() || 'Team Leader' });
      toast.success(isLogin ? `Welcome back, ${user.name.split(' ')[0]}!` : `Welcome to TaskFlow, ${user.name.split(' ')[0]}!`);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/">
          <Logo />
        </Link>
        <div className={`mx-auto flex w-full ${isLogin ? 'max-w-sm' : 'max-w-md'} flex-1 flex-col justify-center py-10`}>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{isLogin ? 'Welcome back' : 'Create your team leader account'}</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {isLogin
              ? 'Team members: use the email and password your team leader sent you.'
              : 'Set up your projects, add your team, and assign their tasks.'}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            {!isLogin && (
              <Field label="Full name" error={errors.name}>
                <Input autoFocus value={form.name} onChange={set('name')} placeholder="Jane Doe" autoComplete="name" />
              </Field>
            )}
            {!isLogin && (
              <Field label="What's your role?" hint="Shown to your team. You can change it later in your profile.">
                <RoleTitlePicker value={form.title} onChange={(title) => setForm((f) => ({ ...f, title }))} />
              </Field>
            )}
            <Field label="Email" error={errors.email}>
              <Input autoFocus={isLogin} type="email" value={form.email} onChange={set('email')} placeholder="you@company.com" autoComplete="email" />
            </Field>
            <Field label="Password" error={errors.password}>
              <PasswordInput
                value={form.password}
                onChange={set('password')}
                placeholder={isLogin ? 'Your password' : 'At least 6 characters'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
              />
            </Field>
            {isLogin && (
              <div className="-mt-2 text-right">
                <Link to="/forgot-password" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
                  Forgot password?
                </Link>
              </div>
            )}
            {!isLogin && (
              <Field label="Confirm password" error={errors.confirm}>
                <PasswordInput value={form.confirm} onChange={set('confirm')} placeholder="Repeat your password" autoComplete="new-password" />
              </Field>
            )}
            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              {isLogin ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {isLogin ? 'Team leader without an account? ' : 'Already have an account? '}
            <Link to={isLogin ? '/register' : '/login'} state={location.state} className="font-medium text-indigo-600 hover:text-indigo-700">
              {isLogin ? 'Sign up' : 'Sign in'}
            </Link>
          </p>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative max-w-md text-white">
          <h2 className="text-3xl font-semibold leading-tight">Every project, every task, one calm place.</h2>
          <ul className="mt-8 space-y-4 text-indigo-100">
            {[
              'Create a project and add your team members',
              'Assign each member their tasks',
              'Members update their work from their own dashboard',
              'Review submitted work: approve it or ask for changes',
            ].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-300" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
