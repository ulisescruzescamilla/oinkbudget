import { fireEvent, render } from '@testing-library/react-native';
import { PlanIncomeStep } from './PlanIncomeStep';
import type { AccountType } from '@/types/AccountType';

const period = { id: 1, start_date: new Date(2026, 5, 1), end_date: new Date(2026, 5, 30), is_active: true };
const accounts = [
  { id: 1, name: 'BBVA', amount: 8000, type: 'debit_card', hidden: false },
  { id: 2, name: 'Efectivo', amount: 500, type: 'cash', hidden: false },
] as AccountType[];

const onAccountChange = jest.fn();

const renderStep = (list = accounts) =>
  render(
    <PlanIncomeStep
      income={0}
      onChange={jest.fn()}
      period={period}
      accountsTotal={8500}
      accounts={list}
      selectedAccount={list[0] ?? null}
      onAccountChange={onAccountChange}
    />
  );

describe('PlanIncomeStep', () => {
  beforeEach(() => jest.clearAllMocks());

  it('marks the selected account and reports a new pick', async () => {
    const { getAllByRole, getByText } = await renderStep();

    expect(getAllByRole('radio').map((r) => r.props.accessibilityState.checked)).toEqual([true, false]);

    await fireEvent.press(getByText('Efectivo'));
    expect(onAccountChange).toHaveBeenCalledWith(accounts[1]);
  });

  it('hides the selector when there are no accounts', async () => {
    const { queryByText } = await renderStep([]);

    expect(queryByText('¿A qué cuenta llega este ingreso?')).toBeNull();
  });
});
