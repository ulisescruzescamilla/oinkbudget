import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import apiClient from './client';
import { isNetworkError, type AppError } from '@/utils/errorHandler';
import { onSessionExpired } from '@/utils/session';

let mockToken: string | null = null;
jest.mock('@/utils/tokenStorage', () => ({
  getToken: jest.fn(async () => mockToken),
  saveToken: jest.fn(async (token: string) => {
    mockToken = token;
  }),
  clearToken: jest.fn(async () => {
    mockToken = null;
  }),
}));

/** Every Authorization header the fake server received, in order. */
let sent: (string | undefined)[] = [];

const httpError = (status: number, config?: InternalAxiosRequestConfig) =>
  new AxiosError('failed', undefined, config, {}, { status, data: {}, headers: {}, config: config!, statusText: '' });

/** Fake server: only `Bearer new` is accepted, everything else is a 401. */
apiClient.defaults.adapter = async (config) => {
  const auth = config.headers.Authorization as string | undefined;
  sent.push(auth);
  if (auth !== 'Bearer new') throw httpError(401, config);
  return { data: 'ok', status: 200, statusText: 'OK', headers: {}, config };
};

const refresh = jest.spyOn(axios, 'post');
const expired = jest.fn();
onSessionExpired(expired);

const caught = (promise: Promise<unknown>): Promise<AppError> =>
  promise.then(
    () => Promise.reject(new Error('expected a rejection')),
    (error: AppError) => error
  );

describe('apiClient interceptors', () => {
  beforeEach(() => {
    mockToken = 'old';
    sent = [];
    refresh.mockReset();
    expired.mockClear();
  });

  it('attaches the stored token', async () => {
    mockToken = 'new';
    await apiClient.get('/accounts');
    expect(sent).toEqual(['Bearer new']);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('sends no token to /login and does not refresh when it answers 401', async () => {
    const error = await caught(apiClient.post('/login', {}));
    expect(error.status).toBe(401);
    expect(sent).toEqual([undefined]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes once for concurrent 401s and replays each request', async () => {
    refresh.mockResolvedValue({ data: { access_token: 'new' } });

    const results = await Promise.all([apiClient.get('/accounts'), apiClient.get('/budgets')]);

    expect(results.map((r) => r.data)).toEqual(['ok', 'ok']);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh.mock.calls[0][0]).toMatch(/\/refresh$/);
    expect(refresh.mock.calls[0][2]?.headers).toMatchObject({ Authorization: 'Bearer old' });
    expect(mockToken).toBe('new');
  });

  it('ends the session when the refresh is rejected', async () => {
    refresh.mockRejectedValue(httpError(401));

    const error = await caught(apiClient.get('/accounts'));

    expect(error.status).toBe(401);
    expect(mockToken).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['unreachable', new AxiosError('Network Error')],
    ['failing', httpError(500)],
  ])('keeps the session when the refresh endpoint is %s', async (_, failure) => {
    refresh.mockRejectedValue(failure);

    const error = await caught(apiClient.get('/accounts'));

    expect(isNetworkError(error)).toBe(!failure.response);
    expect(mockToken).toBe('old');
    expect(expired).not.toHaveBeenCalled();
  });
});
