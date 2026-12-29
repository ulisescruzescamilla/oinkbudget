import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'auth_token';
const EMAIL_KEY = 'auth_email';
const KEEP_KEY = 'auth_keep_session';

/** Stores the access token in the device keychain. */
export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

/** Returns the stored access token, or null when signed out. */
export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

/** Removes the stored access token. */
export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

/** Remembers who signed in last, to know whose data is cached on the device. */
export async function saveLastEmail(email: string): Promise<void> {
  await SecureStore.setItemAsync(EMAIL_KEY, email);
}

/** Returns the email of the last account that signed in, if any. */
export async function getLastEmail(): Promise<string | null> {
  return SecureStore.getItemAsync(EMAIL_KEY);
}

/** Remembers whether the user asked to stay signed in across app launches. */
export async function saveKeepSession(keep: boolean): Promise<void> {
  await SecureStore.setItemAsync(KEEP_KEY, keep ? '1' : '0');
}

/** Whether the session should survive an app restart. Defaults to true when never set. */
export async function getKeepSession(): Promise<boolean> {
  return (await SecureStore.getItemAsync(KEEP_KEY)) !== '0';
}
