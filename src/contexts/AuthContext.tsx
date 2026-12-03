import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dataAdapter } from '../services';
import type { AuthUser, RuntimeInfo, SignUpInput } from '../services/types';
import { DataError } from '../services/types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  runtime: RuntimeInfo | null;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  register: (input: SignUpInput) => Promise<AuthUser>;
  demoSignIn: (role: 'student' | 'admin') => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [runtime, setRuntime] = useState<RuntimeInfo | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [session, info] = await Promise.all([
          dataAdapter.auth.getSession(),
          dataAdapter.runtime ? dataAdapter.runtime() : Promise.resolve(null),
        ]);
        if (!active) return;
        setUser(session);
        setRuntime(info);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await dataAdapter.auth.signIn(email, password);
    setUser(next);
    return next;
  }, []);

  const register = useCallback(async (input: SignUpInput) => {
    const next = await dataAdapter.auth.signUp(input);
    setUser(next);
    return next;
  }, []);

  const demoSignIn = useCallback(async (role: 'student' | 'admin') => {
    const next = role === 'admin'
      ? await dataAdapter.auth.demoSignIn('admin')
      : await dataAdapter.auth.demoSignIn('student');
    setUser(next);
    return next;
  }, []);

  const signOut = useCallback(async () => {
    await dataAdapter.auth.signOut();
    setUser(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const session = await dataAdapter.auth.getSession();
    setUser(session);
  }, []);

  const value = useMemo(
    () => ({ user, loading, runtime, signIn, register, demoSignIn, signOut, refreshSession }),
    [user, loading, runtime, signIn, register, demoSignIn, signOut, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

export function errorMessage(error: unknown): string {
  if (error instanceof DataError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
