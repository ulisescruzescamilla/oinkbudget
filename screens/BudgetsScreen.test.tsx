import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { BudgetsScreen } from './BudgetsScreen';
import { useBudgets } from '@/hooks/useBudgets';
import { usePeriods } from '@/hooks/usePeriods';
import type { BudgetType } from '@/types/BudgetType';
import type { PeriodType } from '@/types/PeriodType';

let mockSubmit: (b: BudgetType) => Promise<unknown>;
let mockEdit: () => void;

jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@/hooks/useBudgets', () => ({ useBudgets: jest.fn() }));
jest.mock('@/services/budgetService', () => ({ budgetService: { countByPeriod: jest.fn().mockResolvedValue({}) } }));
jest.mock('@/hooks/usePeriods', () => ({ usePeriods: jest.fn() }));
let mockOnline = true;
jest.mock('@/hooks/useSyncStatus', () => ({ useSyncStatus: () => ({ isOnline: mockOnline }) }));
jest.mock('@/navigation/ScreenLayout', () => ({
  ScreenLayout: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/components/ui', () => {
  const { Text, View } = require('react-native');
  const Pass = ({ children }: { children?: React.ReactNode }) => <View>{children}</View>;
  return { askConfirm: jest.fn(), Button: ({ children, disabled }: { children: React.ReactNode; disabled?: boolean }) => (
    <Text accessibilityState={{ disabled: !!disabled }}>{children}</Text>
  ), Card: Pass, CardHeader: Pass, Pill: Pass, Sheet: Pass, Text };
});
jest.mock('@/components/features', () => {
  const { Text } = require('react-native');
  return {
    AllocationBar: () => null,
    PeriodSelector: () => null,
    notifySuccess: jest.fn(),
    EmptyState: ({ message }: { message: string }) => <Text>{message}</Text>,
    BudgetAccordionCard: ({ onEdit }: { onEdit: () => void }) => {
      mockEdit = onEdit;
      return null;
    },
    NewBudgetForm: ({ onSubmit }: { onSubmit: (b: BudgetType) => Promise<unknown> }) => {
      mockSubmit = onSubmit;
      return null;
    },
  };
});

const period = (id: number, is_active: boolean): PeriodType => ({
  id,
  start_date: new Date(2026, id, 1),
  end_date: new Date(2026, id, 28),
  is_active,
});
const periods = [period(3, true), period(2, false)];
const draft = { id: null, name: 'Renta', max_limit: 100 } as BudgetType;
const createBudget = jest.fn();
const updateBudget = jest.fn();

/** Renders the screen with the given selection and loaded budgets. */
const setup = async (selected: PeriodType | null, budgets: BudgetType[] = []) => {
  jest.mocked(usePeriods).mockReturnValue({
    periods, selected, select: jest.fn(), loading: false, error: null, refresh: jest.fn(),
  });
  jest.mocked(useBudgets).mockReturnValue({
    budgets, loading: false, error: null, fieldErrors: null, allocatedPercentage: 0,
    refresh: jest.fn(), clearFieldErrors: jest.fn(), createBudget, updateBudget, removeBudget: jest.fn(),
  });
  await render(<BudgetsScreen />);
};

describe('BudgetsScreen periods', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOnline = true;
  });

  it.each([[true, false], [false, true]])('with online=%s disables the plan wizard button: %s', async (online, disabled) => {
    mockOnline = online;
    await setup(null);
    expect(screen.getByText('Armar mi plan con el asistente').props.accessibilityState).toEqual({ disabled });
  });

  it('loads the budgets of the selected period', async () => {
    await setup(periods[1]);
    expect(useBudgets).toHaveBeenCalledWith(2);
    expect(screen.getByText('Aún no hay presupuestos en este periodo.')).toBeTruthy();
  });

  it('loads every budget when no period is selected', async () => {
    await setup(null);
    expect(useBudgets).toHaveBeenCalledWith(null);
  });

  it('creates a budget in the selected period', async () => {
    await setup(periods[1]);
    await act(() => mockSubmit(draft));
    expect(createBudget).toHaveBeenCalledWith(expect.objectContaining({ period_id: 2 }));
  });

  it('creates a budget in the active period when no period is selected', async () => {
    await setup(null);
    await act(() => mockSubmit(draft));
    expect(createBudget).toHaveBeenCalledWith(expect.objectContaining({ period_id: 3 }));
  });

  it('keeps the period of the budget being edited', async () => {
    const existing = { ...draft, id: 9, period_id: 2 };
    await setup(periods[0], [existing]);
    await act(() => mockEdit());
    await act(() => mockSubmit({ ...draft, id: 9 }));
    expect(updateBudget).toHaveBeenCalledWith(expect.objectContaining({ id: 9, period_id: 2 }));
  });
});
