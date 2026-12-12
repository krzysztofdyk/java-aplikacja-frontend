import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { accountsApi, authApi } from '../api/endpoints';
import type { Account } from '../api/types';
import { clearSession, getSession, saveSession, setSessionExpiredHandler, type Session } from './session';

interface Auth {
  session: Session | null;
  /** How the last session ended; null when there was none. */
  ended: 'expired' | 'logout' | null;
  login: (login: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(getSession);
  const [ended, setEnded] = useState<Auth['ended']>(null);

  const end = useCallback((how: 'expired' | 'logout') => {
    clearSession();
    setSession(null);
    setEnded(how);
    // Nothing of this user may be shown to the next one.
    queryClient.clear();
  }, [queryClient]);

  const login = useCallback(async (name: string, password: string) => {
    const response = await authApi.login(name, password);
    queryClient.clear();
    setSession(saveSession(response));
    setEnded(null);
  }, [queryClient]);

  useEffect(() => setSessionExpiredHandler(() => end('expired')), [end]);

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => end('expired'), Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [session, end]);

  const value = useMemo(() => ({ session, ended, login, logout: () => end('logout') }), [session, ended, login, end]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): Auth {
  const auth = use(AuthContext);
  if (!auth) throw new Error('useAuth needs AuthProvider');
  return auth;
}

export const useMeQuery = () => useQuery({ queryKey: ['me'], queryFn: accountsApi.me });

const MeContext = createContext<Account | null>(null);
export const MeProvider = MeContext;

/** The logged-in account. Available on every page inside the main layout. */
export function useMe(): Account & { isAdmin: boolean } {
  const me = use(MeContext);
  if (!me) throw new Error('useMe needs the main layout');
  // The present role of the account, because the one from the login may be out of date.
  return useMemo(() => ({ ...me, isAdmin: me.accountRole === 'Admin' }), [me]);
}
