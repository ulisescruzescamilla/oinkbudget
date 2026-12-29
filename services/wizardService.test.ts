import apiClient from '@/api/client';
import { isOnline } from '@/utils/networkStatus';
import { accountService } from './accountService';
import { budgetService } from './budgetService';
import { wizardService } from './wizardService';

jest.mock('@/api/client', () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock('@/utils/networkStatus', () => ({ isOnline: jest.fn(), recordApiOutcome: jest.fn() }));
jest.mock('./accountService', () => ({ accountService: { getAll: jest.fn() } }));
jest.mock('./budgetService', () => ({ budgetService: { getByPeriod: jest.fn() } }));

const post = apiClient.post as jest.Mock;
const payload = {
  period_id: 2,
  income: { amount: 4700, account_id: 1, category_id: null, description: 'Ingreso del plan', created_at: new Date('2026-06-01T12:00:00Z') },
  budgets: [{ recurrent_budget_id: 1, max_limit: 3000 }],
};

describe('wizardService.create', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (isOnline as jest.Mock).mockReturnValue(true);
    post.mockResolvedValue({ data: {} });
  });

  it('sends one request and refreshes the local mirrors', async () => {
    (accountService.getAll as jest.Mock).mockRejectedValue(new Error('boom'));

    await wizardService.create(payload);

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/wizard-budget', {
      ...payload,
      income: { ...payload.income, created_at: '2026-06-01T12:00:00.000Z' },
    });
    expect(budgetService.getByPeriod).toHaveBeenCalledWith(2);
  });

  it('does not send anything offline', async () => {
    (isOnline as jest.Mock).mockReturnValue(false);

    await expect(wizardService.create(payload)).rejects.toMatchObject({ message: expect.stringContaining('conexión') });
    expect(post).not.toHaveBeenCalled();
  });
});
