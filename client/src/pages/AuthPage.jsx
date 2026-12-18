import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function AuthPage() {
  const { login, register, confirmRegistration, resendCode, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/events';

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'confirm'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);

    try {
      if (mode === 'login') {
        const res = await login(email.trim(), password);
        if (res && res.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
          setMode('confirm');
          setInfo('Please verify your email with the confirmation code sent to your inbox.');
        } else {
          navigate(redirectTo, { replace: true });
        }
      } else if (mode === 'signup') {
        const res = await register({ email: email.trim(), password, name: name.trim() });
        if (res.isSignUpComplete) {
          await login(email.trim(), password);
          navigate(redirectTo, { replace: true });
        } else {
          setMode('confirm');
          setInfo('Verification code sent to your email. Enter it below to activate your account.');
        }
      } else if (mode === 'confirm') {
        await confirmRegistration(email.trim(), code.trim());
        await login(email.trim(), password);
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    try {
      await resendCode(email.trim());
      setInfo('A new verification code has been sent.');
    } catch (err) {
      setError(err.message || 'Could not resend code.');
    }
  }

  return (
    <div className="max-w-md mx-auto mt-8 bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold text-stone-900">
          {mode === 'login' && 'Sign in to Secret Santa'}
          {mode === 'signup' && 'Create your account'}
          {mode === 'confirm' && 'Verify your email'}
        </h1>
        <p className="text-sm text-stone-600">
          Secured by Amazon Cognito
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {info && (
        <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
          {info}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-stone-700 mb-1">
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sumit Sharma"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-xs font-semibold text-stone-700 mb-1">
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
          />
        </div>

        {mode !== 'confirm' && (
          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-stone-700 mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 8 chars (upper, lower, number)"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
        )}

        {mode === 'confirm' && (
          <div>
            <label htmlFor="auth-code" className="block text-xs font-semibold text-stone-700 mb-1">
              Verification Code
            </label>
            <input
              id="auth-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !isConfigured}
          className="w-full py-2.5 rounded-lg bg-red-700 text-white font-semibold text-sm hover:bg-red-800 disabled:opacity-50 cursor-pointer"
        >
          {busy
            ? 'Please wait...'
            : mode === 'login'
              ? 'Sign In'
              : mode === 'signup'
                ? 'Create Account'
                : 'Confirm & Sign In'}
        </button>
      </form>

      <div className="text-center text-sm text-stone-600 space-y-2 pt-2 border-t border-stone-100">
        {mode === 'login' && (
          <p>
            New here?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className="font-semibold text-red-700 hover:underline cursor-pointer"
            >
              Create an account
            </button>
          </p>
        )}
        {mode === 'signup' && (
          <p>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className="font-semibold text-red-700 hover:underline cursor-pointer"
            >
              Sign in
            </button>
          </p>
        )}
        {mode === 'confirm' && (
          <button
            type="button"
            onClick={handleResend}
            className="font-semibold text-red-700 hover:underline cursor-pointer"
          >
            Resend verification code
          </button>
        )}
      </div>
    </div>
  );
}
