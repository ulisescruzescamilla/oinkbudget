import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { AuthTokenType } from '@/types/AuthType';
import { getToken, saveToken, clearToken } from '@/utils/tokenStorage';
import { normalizeError } from '@/utils/errorHandler';
import { emitSessionExpired } from '@/utils/session';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://app.home.lab:8081/api';

/** The one endpoint that is called without a token. */
export const LOGIN_PATH = '/login';
const REFRESH_PATH = '/refresh';

/** Request config flagged once it has been replayed with a renewed token. */
type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/** The refresh in flight, shared by every request that got a 401 meanwhile. */
let refreshing: Promise<void> | null = null;

/** True when the API rejected the refresh itself, as opposed to being unreachable or failing. */
function isRejected(error: unknown): boolean {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429;
}

/**
 * Exchanges the current token for a new one and stores it. Uses plain `axios`
 * so the call skips the interceptors below. Ends the session only when the API
 * rejects the token; a network or server failure keeps it, so the app stays
 * usable offline.
 *
 * @param token - The token the API just rejected
 */
function refreshToken(token: string): Promise<void> {
  refreshing ??= (async () => {
    try {
      const { data } = await axios.post<AuthTokenType>(`${BASE_URL}${REFRESH_PATH}`, null, {
        timeout: 10000,
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      });
      // The user may have logged out while this was in flight.
      if ((await getToken()) === token) await saveToken(data.access_token);
    } catch (error) {
      if (isRejected(error)) {
        await clearToken();
        emitSessionExpired();
      }
      throw error;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

// Attach auth token to every request
apiClient.interceptors.request.use(
  async (config) => {
    if (config.url === LOGIN_PATH) return config;
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Renew the token on 401 and replay the request once; normalize every error.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config as RetriableConfig | undefined;
    if (error.response?.status !== 401 || !config || config.url === LOGIN_PATH || config._retried) {
      return Promise.reject(normalizeError(error));
    }

    const token = await getToken();
    if (!token) {
      emitSessionExpired();
      return Promise.reject(normalizeError(error));
    }

    try {
      // Another request may have renewed the token since this one was sent: replay with it.
      if (config.headers.Authorization === `Bearer ${token}`) await refreshToken(token);
      const newToken = await getToken();
      // Logged out while the refresh was in flight.
      if (!newToken) return Promise.reject(normalizeError(error));
      config.headers.Authorization = `Bearer ${newToken}`;
      config._retried = true;
      return apiClient(config);
    } catch (refreshError) {
      return Promise.reject(normalizeError(refreshError));
    }
  }
);

export default apiClient;
