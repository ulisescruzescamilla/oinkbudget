type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Subscribes to the end of the session (the API rejected the token).
 *
 * @param listener - Called every time the session expires
 * @returns A function that removes the listener
 */
export function onSessionExpired(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Notifies every subscriber that the session has ended. */
export function emitSessionExpired(): void {
  listeners.forEach((listener) => listener());
}
