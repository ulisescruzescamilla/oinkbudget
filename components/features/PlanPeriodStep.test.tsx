import { fireEvent, render } from '@testing-library/react-native';
import { PlanPeriodStep } from './PlanPeriodStep';

const june = { id: 1, start_date: new Date(2026, 5, 1), end_date: new Date(2026, 5, 30), is_active: true };
const may = { id: 2, start_date: new Date(2026, 4, 1), end_date: new Date(2026, 4, 31), is_active: false };

const onSelect = jest.fn();
const onNewPeriod = jest.fn();

const renderStep = (periods = [may, june], errorMessage?: string) =>
  render(
    <PlanPeriodStep
      periods={periods}
      selectedId={1}
      onSelect={onSelect}
      counts={{ 1: 6 }}
      onNewPeriod={onNewPeriod}
      errorMessage={errorMessage}
    />
  );

describe('PlanPeriodStep', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists the periods newest first with their status and budget count', async () => {
    const { getAllByText, getByText } = await renderStep();

    const titles = getAllByText(/ 2026$/).map((node) => node.props.children);
    expect(titles).toEqual(['1 jun – 30 jun 2026', '1 may – 31 may 2026']);
    expect(getByText('Activo · 6 presupuestos')).toBeTruthy();
    expect(getByText('Cerrado · Sin presupuestos')).toBeTruthy();
  });

  it('selects a period and opens the new-period form', async () => {
    const { getByText } = await renderStep();

    await fireEvent.press(getByText('1 may – 31 may 2026'));
    expect(onSelect).toHaveBeenCalledWith(2);

    await fireEvent.press(getByText('Crear nuevo periodo'));
    expect(onNewPeriod).toHaveBeenCalled();
  });

  it('shows the load error and the create row when there are no periods', async () => {
    const { getByText } = await renderStep([], 'Sin conexión');

    expect(getByText('Sin conexión')).toBeTruthy();
    expect(getByText('Crear nuevo periodo')).toBeTruthy();
  });
});
