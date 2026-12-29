const mockRunAsync = jest.fn();
const mockGetFirstAsync = jest.fn();
const mockGetAllAsync = jest.fn();

jest.mock('.', () => ({
  getDBConnection: async () => ({ runAsync: mockRunAsync, getFirstAsync: mockGetFirstAsync, getAllAsync: mockGetAllAsync }),
}));
jest.mock('./clientId', () => ({ generateClientId: () => 'client-1' }));

import type { BudgetType } from '@/types/BudgetType';
import { countByPeriod, upsertFromServer } from './budgetRepository';

describe('budgetRepository.upsertFromServer', () => {
  const fromApi = { id: 3, name: 'Renta', max_limit: 3000, percentage_value: 30 } as BudgetType;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('inserts a budget without period as monthly', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    await upsertFromServer(fromApi);
    const params = mockRunAsync.mock.calls[0][1];
    expect(params).toContain('monthly');
    expect(params).not.toContain(undefined);
  });

  it('updates an existing budget without period as monthly', async () => {
    mockGetFirstAsync.mockResolvedValue({ client_id: 'client-1', id: 3 });
    await upsertFromServer(fromApi);
    const params = mockRunAsync.mock.calls[0][1];
    expect(params).toContain('monthly');
    expect(params).not.toContain(undefined);
  });
});

describe('budgetRepository.countByPeriod', () => {
  it('maps period ids to their budget count', async () => {
    mockGetAllAsync.mockResolvedValue([{ period_id: 3, total: 2 }, { period_id: 2, total: 1 }]);
    expect(await countByPeriod()).toEqual({ 3: 2, 2: 1 });
  });
});
