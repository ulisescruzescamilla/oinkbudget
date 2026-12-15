import apiClient from '@/api/client';
import { clearLocalData } from '@/database';
import * as tokenStorage from '@/utils/tokenStorage';
import { authService } from './authService';

jest.mock('@/api/client', () => ({
  __esModule: true,
  LOGIN_PATH: '/login',
  default: { post: jest.fn() },
}));
jest.mock('@/database', () => ({ clearLocalData: jest.fn() }));
jest.mock('@/utils/tokenStorage');
jest.mock('@/utils/recentPicks', () => ({ clearRecentPicks: jest.fn() }));

const credentials = { email: 'admin@example.com', password: 'password' };

describe('authService.login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (apiClient.post as jest.Mock).mockResolvedValue({
      data: { access_token: 'jwt', token_type: 'bearer', expires_in: 3600 },
    });
  });

  it('posts the credentials to /login and stores the token', async () => {
    await authService.login(credentials);

    expect(apiClient.post).toHaveBeenCalledWith('/login', credentials);
    expect(tokenStorage.saveToken).toHaveBeenCalledWith('jwt');
    expect(clearLocalData).not.toHaveBeenCalled();
  });

  it('keeps the cached data when the same account signs in again', async () => {
    (tokenStorage.getLastEmail as jest.Mock).mockResolvedValue('admin@example.com');

    await authService.login({ ...credentials, email: 'Admin@Example.com' });

    expect(clearLocalData).not.toHaveBeenCalled();
  });

  it('erases the cached data when a different account signs in', async () => {
    (tokenStorage.getLastEmail as jest.Mock).mockResolvedValue('someone@example.com');

    await authService.login(credentials);

    expect(clearLocalData).toHaveBeenCalled();
  });
});
