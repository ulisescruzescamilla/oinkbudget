import { act, renderHook } from '@testing-library/react-native';
import { PLAN_STEP, usePlanWizard } from './usePlanWizard';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { usePeriods } from '@/hooks/usePeriods';
import { wizardService } from '@/services/wizardService';
import { useRecurrentBudgets } from '@/hooks/useRecurrentBudgets';

jest.mock('@/hooks/useAccounts');
jest.mock('@/hooks/useCategories');
jest.mock('@/hooks/usePeriods');
jest.mock('@/services/wizardService', () => ({ wizardService: { create: jest.fn() } }));
jest.mock('@/hooks/useRecurrentBudgets');

const recurrentBudgets = [
  { id: 1, name: 'Renta', icon_code: 'house', color: '#111111' },
  { id: 2, name: 'Ahorro', icon_code: 'piggy', color: '#222222' },
];

const accounts = [
  { id: 1, name: 'BBVA', amount: 8000, type: 'bank', hidden: false },
  { id: 2, name: 'Oculta', amount: 500, type: 'cash', hidden: true },
];

const periods = [
  { id: 1, start_date: new Date(2026, 4, 1), end_date: new Date(2026, 4, 31), is_active: false },
  { id: 2, start_date: new Date(2026, 5, 1), end_date: new Date(2026, 5, 30), is_active: true },
  { id: 3, start_date: new Date(2026, 6, 1), end_date: new Date(2026, 6, 31), is_active: false },
];
const create = wizardService.create as jest.Mock;

const categories = [
  { id: 10, name: 'Otro', type: 'income' },
  { id: 11, name: 'Comida', type: 'expense' },
  { id: 12, name: 'Salario', type: 'income' },
];

const refreshAccounts = jest.fn();

/** Renders the hook and walks it to the split step with an income of 4,700. */
async function atSplitStep() {
  const hook = await renderHook(() => usePlanWizard());
  await act(async () => { await hook.result.current.next(); });
  await act(async () => { hook.result.current.setIncome(4700); });
  await act(async () => { await hook.result.current.next(); });
  return hook;
}

describe('usePlanWizard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAccounts as jest.Mock).mockReturnValue({ accounts, refresh: refreshAccounts });
    (usePeriods as jest.Mock).mockReturnValue({ periods });
    create.mockResolvedValue(undefined);
    (useCategories as jest.Mock).mockReturnValue({ categories });
    (useRecurrentBudgets as jest.Mock).mockReturnValue({ recurrentBudgets });
  });

  it('picks the active period by default, else the newest', async () => {
    const { result } = await renderHook(() => usePlanWizard());
    expect(refreshAccounts).toHaveBeenCalled();
    expect(result.current.period?.id).toBe(2);
    expect(result.current.accountsTotal).toBe(8000);

    await act(async () => { result.current.setPeriodId(1); });
    expect(result.current.period?.id).toBe(1);

    (usePeriods as jest.Mock).mockReturnValue({ periods: [periods[0], periods[2]] });
    const { result: noActive } = await renderHook(() => usePlanWizard());
    expect(noActive.current.period?.id).toBe(3);
  });

  it('does not leave the period step without a period', async () => {
    (usePeriods as jest.Mock).mockReturnValue({ periods: [] });
    const { result } = await renderHook(() => usePlanWizard());

    await act(async () => { await result.current.next(); });

    expect(result.current.step).toBe(PLAN_STEP.period);
  });

  it('does not leave the income step without an income', async () => {
    const { result } = await renderHook(() => usePlanWizard());
    await act(async () => { await result.current.next(); });
    expect(result.current.step).toBe(PLAN_STEP.income);

    await act(async () => { await result.current.next(); });
    expect(result.current.step).toBe(PLAN_STEP.income);
  });

  it('seeds the split with the suggestion on first arrival', async () => {
    const { result } = await atSplitStep();

    expect(result.current.step).toBe(PLAN_STEP.split);
    expect(result.current.rows).toEqual([
      { recurrent_budget_id: 1, amount: 3000 },
      { recurrent_budget_id: 2, amount: 1700 },
    ]);
    expect(result.current.remaining).toBe(0);
  });

  it('reloads on entering the split step and applies the suggestion', async () => {
    const refresh = jest.fn().mockResolvedValue(recurrentBudgets);
    (useRecurrentBudgets as jest.Mock).mockReturnValue({ recurrentBudgets: [], refresh });

    const { result } = await atSplitStep();

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(result.current.rows).toEqual([
      { recurrent_budget_id: 1, amount: 3000 },
      { recurrent_budget_id: 2, amount: 1700 },
    ]);
  });

  it('does not reload recurrent budgets already loaded', async () => {
    const refresh = jest.fn();
    (useRecurrentBudgets as jest.Mock).mockReturnValue({ recurrentBudgets, refresh });

    await atSplitStep();

    expect(refresh).not.toHaveBeenCalled();
  });

  it('caps a row so the split never exceeds the income', async () => {
    const { result } = await atSplitStep();

    await act(async () => { result.current.setRowAmount(2, 4000); });

    expect(result.current.rows[1].amount).toBe(1700);
  });

  it('sends the whole plan in one request', async () => {
    const savings = { id: 3, name: 'Ahorros', amount: 100, type: 'cash', hidden: false };
    const unsynced = { id: null, client_id: 'x', name: 'Nueva', amount: 1, type: 'cash', hidden: false };
    (useAccounts as jest.Mock).mockReturnValue({ accounts: [...accounts, savings, unsynced], refresh: refreshAccounts });
    const { result } = await atSplitStep();
    expect(result.current.accounts.map((a) => a.id)).toEqual([1, 3]);
    await act(async () => { result.current.setIncomeAccount(savings as never); });
    await act(async () => { result.current.setPeriodId(3); });

    await act(async () => { await result.current.next(); });

    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({
      period_id: 3,
      income: {
        amount: 4700,
        account_id: 3,
        category_id: 12,
        description: 'Ingreso del plan',
        created_at: expect.any(Date),
      },
      budgets: [
        { recurrent_budget_id: 1, max_limit: 3000 },
        { recurrent_budget_id: 2, max_limit: 1700 },
      ],
    });
    expect(result.current.step).toBe(PLAN_STEP.done);
  });

  it('leaves out rows without an amount', async () => {
    const { result } = await atSplitStep();
    await act(async () => { result.current.setRowAmount(2, 0); });

    await act(async () => { await result.current.next(); });

    expect(create.mock.calls[0][0].budgets).toEqual([{ recurrent_budget_id: 1, max_limit: 3000 }]);
  });

  it('stays on the split step with the server reason when the plan is rejected', async () => {
    create.mockRejectedValue({ status: 422, message: 'El periodo no existe' });
    const { result } = await atSplitStep();

    await act(async () => { await result.current.next(); });

    expect(result.current.step).toBe(PLAN_STEP.split);
    expect(result.current.submitError).toBe('El periodo no existe');
  });

  it('does not leave the income step without an account', async () => {
    (useAccounts as jest.Mock).mockReturnValue({ accounts: [], refresh: refreshAccounts });
    const { result } = await atSplitStep();

    expect(result.current.step).toBe(PLAN_STEP.income);
  });
});
