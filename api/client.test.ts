import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import apiClient, { LOGIN_PATH } from './client';
import * as tokenStorage from '@/utils/tokenStorage';
import { onSessionExpired } from '@/utils/session';

jest.mock('@/utils/tokenStorage', () => ({
  getToken: jest.fn(),
  saveToken: jest.fn(),
  clearToken: jest.fn(),
}));

const storage = jest.mocked(tokenStorage);
let stored: string | null;
let sent: { url?: string; authorization?: string }[];
let refreshCalls: (string | undefined)[];
let refreshResult: () => Promise<string>;
let onRequest: (authorization?: string) => number;

/** Fake transport for both `apiClient` and the plain axios refresh call. */
const adapter = async (config: InternalAxiosRequestConfig) => {
  const authorization = config.headers.Authorization as string | undefined;
  const ok = (data: unknown) => ({ data, status: 200, statusText: 'OK', headers: {}, config });
  const fail = (status: number) =>
    new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, {
      data: {}, status, statusText: '', headers: {}, config,
    });

  if (config.url?.endsWith('/refresh')) {
    refreshCalls.push(authorization);
    try {
      return ok({ access_token: await refreshResult() });
    } catch (e) {
      throw e === 'network' ? new AxiosError('offline', 'ERR_NETWORK', config) : fail(e as number);
    }
  }
  sent.push({ url: config.url, authorization });
  const status = onRequest(authorization);
  if (status !== 200) throw fail(status);
  return ok([]);
};

describe('apiClient', () => {
  const expired = jest.fn();
  let unsubscribe: () => void;

  beforeEach(() => {
    jest.clearAllMocks();
    stored = 'old';
    sent = [];
    refreshCalls = [];
    refreshResult = async () => 'new';
    onRequest = (authorization) => (authorization === 'Bearer old' ? 401 : 200);
    storage.getToken.mockImplementation(async () => stored);
    storage.saveToken.mockImplementation(async (t) => void (stored = t));
    storage.clearToken.mockImplementation(async () => void (stored = null));
    axios.defaults.adapter = adapter;
    apiClient.defaults.adapter = adapter;
    unsubscribe = onSessionExpired(expired);
  });

  afterEach(() => unsubscribe());

  it('attaches the stored token', async () => {
    onRequest = () => 200;
    await apiClient.get('/accounts');
    expect(sent).toEqual([{ url: '/accounts', authorization: 'Bearer old' }]);
  });

  it('sends no token to /login', async () => {
    onRequest = () => 200;
    await apiClient.post(LOGIN_PATH, {});
    expect(sent[0].authorization).toBeUndefined();
  });

  it('refreshes on 401 and replays with the new token', async () => {
    await apiClient.get('/accounts');
    expect(refreshCalls).toEqual(['Bearer old']);
    expect(sent.map((r) => r.authorization)).toEqual(['Bearer old', 'Bearer new']);
  });

  it('does not refresh again when the token was renewed after the request left', async () => {
    onRequest = (authorization) => {
      if (authorization !== 'Bearer old') return 200;
      stored = 'newer';
      return 401;
    };
    await apiClient.get('/accounts');
    expect(refreshCalls).toEqual([]);
    expect(sent.map((r) => r.authorization)).toEqual(['Bearer old', 'Bearer newer']);
  });

  it('ends the session when the refresh is rejected', async () => {
    refreshResult = () => Promise.reject(401);
    await expect(apiClient.get('/accounts')).rejects.toBeDefined();
    expect(stored).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('keeps the session when the refresh cannot reach the API', async () => {
    refreshResult = () => Promise.reject('network');
    await expect(apiClient.get('/accounts')).rejects.toBeDefined();
    expect(stored).toBe('old');
    expect(expired).not.toHaveBeenCalled();
  });
});
