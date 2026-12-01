import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2 } from 'lucide-react';
import { authApi } from '../lib/api';
import { Button, Field, Input } from '../components/ui';
import { Logo } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';

const PasswordResetPage = ({ mode = 'request' }) => {
  const { token } = useParams();
  const { logout } = useAuth();
  const isReset = mode === 'reset';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (isReset) {
      if (password.length < 6) return toast.error('Password must be at least 6 characters');
      if (password !== confirmPassword) return toast.error("Passwords don't match");
    } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return toast.error('Please enter a valid email address');
    }

    setSubmitting(true);
    try {
      if (isReset) {
        const result = await authApi.resetPassword(token, password);
        await logout();
        toast.success(result.message);
      } else {
        const result = await authApi.requestPasswordReset(email.trim());
        toast.success(result.message);
      }
      setComplete(true);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col px-6 py-8 sm:px-12">
      <Link to="/"><Logo /></Link>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        {complete ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
              {isReset ? 'Password updated' : 'Check your email'}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {isReset
                ? 'Your password has been changed. Sign in with your new password.'
                : 'If an account exists for that email, a reset link is on its way. The link expires in 30 minutes.'}
            </p>
            <Link to="/login" className="mt-6 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700">
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {isReset ? 'Choose a new password' : 'Reset your password'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {isReset
                ? 'Use at least 6 characters for your new password.'
                : 'Enter the email address associated with your account and we will send you a reset link.'}
            </p>
            <form onSubmit={submit} className="mt-8 space-y-4">
              {isReset ? (
                <>
                  <Field label="New password">
                    <Input
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="At least 6 characters"
                      required
                      minLength={6}
                    />
                  </Field>
                  <Field label="Confirm new password">
                    <Input
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Enter your new password again"
                      required
                      minLength={6}
                    />
                  </Field>
                </>
              ) : (
                <Field label="Email">
                  <Input
                    autoFocus
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    required
                  />
                </Field>
              )}
              <Button type="submit" size="lg" className="w-full" loading={submitting}>
                {isReset ? 'Reset password' : 'Send reset link'}
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-500">
              Remembered it?{' '}
              <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">Sign in</Link>
            </p>
          </>
        )}
      </main>
    </div>
  );
};

export default PasswordResetPage;
