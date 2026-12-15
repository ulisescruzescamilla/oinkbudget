/**
 * Lets the API layer tell the UI that the session can no longer be renewed,
 * without the API layer importing anything from the UI.
 */
type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Subscribes to session expiry.
 *
 * @returns Unsubscribe function
 */
export function onSessionExpired(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Announces that the stored token was rejected and could not be renewed. */
export function emitSessionExpired(): void {
  listeners.forEach((listener) => listener());
}
