import apiClient, { LOGIN_PATH } from '@/api/client';
import { clearLocalData } from '@/database';
import type { AuthTokenType, LoginPayload } from '@/types/AuthType';
import { saveToken, clearToken, getLastEmail, saveLastEmail, saveKeepSession } from '@/utils/tokenStorage';
import { clearRecentPicks } from '@/utils/recentPicks';

export const authService = {
  /**
   * Signs in and stores the token. When the account differs from the previous
   * one, the data cached on the device is erased, so it is neither shown
   * to nor uploaded by the new account.
   *
   * @param payload - Credentials
   * @param keepSession - Whether to stay signed in across app launches
   */
  async login(payload: LoginPayload, keepSession = true): Promise<void> {
    const { data } = await apiClient.post<AuthTokenType>(LOGIN_PATH, payload);
    const email = payload.email.trim().toLowerCase();
    const previous = await getLastEmail();
    if (previous && previous !== email) {
      await clearLocalData();
      clearRecentPicks();
    }
    await saveToken(data.access_token);
    await saveLastEmail(email);
    await saveKeepSession(keepSession);
  },

  /** Forgets the token. Cached data and queued writes stay for the next login. */
  async logout(): Promise<void> {
    await clearToken();
  },
};
