import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createLoginPayload, loginRequest, logoutRequest } from './auth-api';
import { loadStoredSession, saveStoredSession } from './auth-storage';
import type { AuthSession } from './types';

type LoginInput = {
  email: string;
  password: string;
};

type AuthContextValue = {
  isAuthenticated: boolean;
  isInitialized: boolean;
  session: AuthSession | null;
  login: (input: LoginInput) => Promise<AuthSession>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    setSession(loadStoredSession());
    setIsInitialized(true);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(session),
      isInitialized,
      session,
      async login(input) {
        const nextSession = await loginRequest(createLoginPayload(input.email, input.password));
        setSession(nextSession);
        saveStoredSession(nextSession);
        return nextSession;
      },
      async logout() {
        try {
          await logoutRequest(session?.token);
        } catch {
          // Clear local state even if the backend logout call fails.
        } finally {
          setSession(null);
          saveStoredSession(null);
        }
      },
    }),
    [isInitialized, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }

  return context;
}
