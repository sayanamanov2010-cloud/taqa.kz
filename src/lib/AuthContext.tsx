import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, missingSupabaseEnv } from '@/lib/supabase';
import { describeError, type ErrorInfo } from '@/lib/errors';

type AuthState = { session: Session | null; ready: boolean; error: ErrorInfo | null };

const AuthContext = createContext<AuthState>({ session: null, ready: false, error: null });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, ready: false, error: null });

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setState({
        session: null,
        ready: true,
        error: {
          message: 'Supabase не настроен: отсутствуют переменные окружения.',
          details: missingSupabaseEnv.map((key) => `missing: ${key}`),
        },
      });
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) console.error('Supabase getSession error:', error);
        setState({
          session: data.session,
          ready: true,
          error: error ? describeError(error, 'auth.getSession') : null,
        });
      })
      .catch((err) => {
        console.error('Supabase getSession failed:', err);
        setState({ session: null, ready: true, error: describeError(err, 'auth.getSession') });
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setState((prev) => ({ ...prev, session: newSession, ready: true }));
    });

    return () => subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  return useContext(AuthContext).session;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
