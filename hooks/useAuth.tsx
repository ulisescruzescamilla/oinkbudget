import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '@/services/authService';
import { syncNow } from '@/services/syncService';
import type { LoginPayload } from '@/types/AuthType';
import type { AppError, FieldErrors } from '@/utils/errorHandler';
import { onSessionExpired } from '@/utils/session';
import { checkOnline } from '@/utils/networkStatus';
import { getKeepSession, getToken } from '@/utils/tokenStorage';

/** `loading` until the stored token has been read at startup. */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: AuthStatus;
  /** Whether a login request is in flight. */
  loading: boolean;
  error: AppError | null;
  /** Per-field validation errors from the last failed login (422 response). */
  fieldErrors: FieldErrors | undefined;
  /** Resolves to whether the login succeeded. */
  login: (payload: LoginPayload, keepSession?: boolean) => Promise<boolean>;
  logout: () => Promise<void>;
  clearErrors: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Decides the status at app launch. A stored token opens the app when the user
 * chose to keep the session, or when the device is offline (login is impossible
 * then); otherwise the token is dropped and the login screen shows.
 */
async function resolveStartupStatus(): Promise<AuthStatus> {
  const token = await getToken();
  if (!token) return 'signedOut';
  if (await getKeepSession()) return 'signedIn';
  if (!(await checkOnline())) return 'signedIn';
  await authService.logout();
  return 'signedOut';
}

/**
 * Holds the session for the whole app. A stored token counts as signed in
 * without asking the server, so the app opens offline; the API interceptor
 * ends the session if the token turns out to be unusable.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  useEffect(() => {
    const unsubscribe = onSessionExpired(() => setStatus('signedOut'));
    resolveStartupStatus()
      .then(setStatus)
      .catch(() => setStatus('signedOut'));
    return unsubscribe;
  }, []);

  const login = useCallback(async (payload: LoginPayload, keepSession = true) => {
    setLoading(true);
    setError(null);
    try {
      await authService.login(payload, keepSession);
      setStatus('signedIn');
      syncNow();
      return true;
    } catch (err) {
      setError(err as AppError);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setStatus('signedOut');
  }, []);

  const clearErrors = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({ status, loading, error, fieldErrors: error?.fieldErrors, login, logout, clearErrors }),
    [status, loading, error, login, logout, clearErrors]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Session state and actions. Must be used under `AuthProvider`. */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
