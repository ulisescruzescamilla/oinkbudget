import apiClient, { LOGIN_PATH } from '@/api/client';
import { clearLocalData } from '@/database';
import type { AuthTokenType, LoginPayload } from '@/types/AuthType';
import { saveToken, clearToken, getLastEmail, saveLastEmail } from '@/utils/tokenStorage';
import { clearRecentPicks } from '@/utils/recentPicks';

export const authService = {
  /**
   * Signs in and stores the token. When the account differs from the previous
   * one, the data cached on the device is erased first, so it is neither shown
   * to nor uploaded by the new account.
   */
  async login(payload: LoginPayload): Promise<void> {
    const { data } = await apiClient.post<AuthTokenType>(LOGIN_PATH, payload);
    const email = payload.email.trim().toLowerCase();
    const previous = await getLastEmail();
    if (previous && previous !== email) {
      await clearLocalData();
      clearRecentPicks();
    }
    await saveToken(data.access_token);
    await saveLastEmail(email);
  },

  /** Forgets the token. Cached data and queued writes stay for the next login. */
  async logout(): Promise<void> {
    await clearToken();
  },
};
