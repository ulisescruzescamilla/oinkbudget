import { createContext, useCallback, useContext, useEffect, useState } from 'react';

/** Fired when the session ends (token invalid, logout, etc.). */
export function onSessionExpired(onExpired: () => void) {
  const context = SessionContext;
  if (!context) return undefined;
  return () => {
    onExpired();
    context._onExpired?.();
  };
}

const SessionContext = createContext<{ _onExpired?: () => void } | null>(null);

/** Wrap your root in `<SessionProvider>` to enable `onSessionExpired`. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [_onExpired, setOnExpired] = useState<(() => void) | undefined>(undefined);
  return (
    <SessionContext.Provider value={{ _onExpired: setOnExpired }}>{children}</SessionContext.Provider>
  );
}

export function useSessionExpired() {
  const context = React.useContext(SessionContext);
  if (!context) throw new Error('useSessionExpired must be used inside SessionProvider');
  return context._onExpired;
}
