import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Lock, Mail } from 'lucide-react';
import { supabase, isSupabaseConfigured, missingSupabaseEnv } from '@/lib/supabase';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ErrorAlert } from '@/components/ErrorAlert';
import { describeError, type ErrorInfo } from '@/lib/errors';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<ErrorInfo | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!isSupabaseConfigured) {
      setError({
        message: 'Supabase не настроен: отсутствуют переменные окружения.',
        details: missingSupabaseEnv.map((key) => `missing: ${key}`),
      });
      return;
    }

    setLoading(true);
    let authError: unknown = null;
    let hasSession = false;
    try {
      if (isSignUp) {
        const res = await supabase.auth.signUp({ email, password });
        authError = res.error;
        hasSession = Boolean(res.data?.session);
      } else {
        const res = await supabase.auth.signInWithPassword({ email, password });
        authError = res.error;
        hasSession = Boolean(res.data?.session);
      }
    } catch (err) {
      authError = err;
    } finally {
      setLoading(false);
    }

    if (authError) {
      console.error('Supabase auth error:', authError);
      setError(describeError(authError, isSignUp ? 'auth.signUp' : 'auth.signInWithPassword'));
      return;
    }

    // Подтверждение почты отключено: после регистрации сразу приходит сессия.
    if (!hasSession) {
      setError({
        message: 'Аккаунт создан, но сессия не получена. Попробуйте войти вручную.',
        details: ['session: null'],
      });
      setIsSignUp(false);
      return;
    }

    navigate('/dashboard', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col px-6 py-8">
      <div className="flex items-center justify-between">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-brand-600 dark:text-brand-400">
          taqa.kz
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pb-16">
        <div className="animate-fade-up">
          <h1 className="text-2xl font-bold tracking-tight">
            {isSignUp ? 'Создать аккаунт' : 'Вход для владельцев'}
          </h1>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            {isSignUp
              ? 'Зарегистрируйтесь, чтобы создать страницу вашего заведения.'
              : 'Войдите, чтобы управлять страницей вашего заведения.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 flex animate-fade-up flex-col gap-3" style={{ animationDelay: '80ms' }}>
          <label className="relative block">
            <Mail size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input pl-11"
            />
          </label>
          <label className="relative block">
            <Lock size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="password"
              required
              minLength={6}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              placeholder="Пароль (минимум 6 символов)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input pl-11"
            />
          </label>

          {error && (
            <ErrorAlert error={error} />
          )}
          {info && (
            <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
              {info}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
            {loading ? <Loader2 size={18} className="animate-spin" /> : isSignUp ? 'Зарегистрироваться' : 'Войти'}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSignUp((v) => !v);
              setError(null);
              setInfo(null);
            }}
            className="mt-1 text-center text-sm text-neutral-500 transition-colors hover:text-brand-600 dark:text-neutral-400 dark:hover:text-brand-400"
          >
            {isSignUp ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
          </button>
        </form>
      </div>
    </div>
  );
}
