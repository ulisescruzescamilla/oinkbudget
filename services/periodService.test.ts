import apiClient from '@/api/client';
import { periodService } from './periodService';

jest.mock('@/api/client', () => ({ __esModule: true, default: { get: jest.fn() } }));

describe('periodService.getAll', () => {
  it('maps API periods, parsing dates as local days', async () => {
    jest.mocked(apiClient.get).mockResolvedValue({
      data: [{ id: '4', start_date: '2026-12-01', end_date: '2026-12-31', is_active: true }],
    });

    await expect(periodService.getAll()).resolves.toEqual([
      { id: 4, start_date: new Date(2026, 11, 1), end_date: new Date(2026, 11, 31), is_active: true },
    ]);
    expect(apiClient.get).toHaveBeenCalledWith('/periods');
  });
});
