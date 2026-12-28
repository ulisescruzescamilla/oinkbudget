import { render, screen, fireEvent } from '@testing-library/react-native';
import { PeriodSelector } from './PeriodSelector';
import type { PeriodType } from '@/types/PeriodType';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, TextInput } = require('react-native');
  return { BottomSheetTextInput: TextInput, BottomSheetScrollView: ScrollView };
});
jest.mock('@/components/ui/Sheet', () => ({
  Sheet: ({ open, children }: { open: boolean; children: React.ReactNode }) => (open ? children : null),
}));

const june: PeriodType = { id: 3, start_date: new Date(2026, 5, 1), end_date: new Date(2026, 5, 30), is_active: true };
const may: PeriodType = { id: 2, start_date: new Date(2026, 4, 1), end_date: new Date(2026, 4, 31), is_active: false };

describe('PeriodSelector', () => {
  it('shows the selected period and marks the active one', async () => {
    await render(<PeriodSelector periods={[june, may]} value={june} onChange={jest.fn()} />);

    expect(screen.getByText('1 jun – 30 jun 2026')).toBeTruthy();
    expect(screen.getByText('Activo')).toBeTruthy();
    expect(screen.queryByText('1 may – 31 may 2026')).toBeNull();
  });

  it('picks another period from the sheet', async () => {
    const onChange = jest.fn();
    await render(<PeriodSelector periods={[june, may]} value={june} onChange={onChange} />);

    await fireEvent.press(screen.getByLabelText(/Cambiar periodo/));
    await fireEvent.press(screen.getByText('1 may – 31 may 2026'));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('shows status pills and budget counts in the sheet', async () => {
    await render(<PeriodSelector periods={[june, may]} value={june} onChange={jest.fn()} counts={{ 3: 2, 2: 1 }} />);

    await fireEvent.press(screen.getByLabelText(/Cambiar periodo/));
    expect(screen.getByText('2 presupuestos')).toBeTruthy();
    expect(screen.getByText('1 presupuesto')).toBeTruthy();
    expect(screen.getByText('Cerrado')).toBeTruthy();
  });

  it('goes back to the active period', async () => {
    const onChange = jest.fn();
    await render(<PeriodSelector periods={[june, may]} value={may} onChange={onChange} />);

    await fireEvent.press(screen.getByLabelText(/Cambiar periodo/));
    await fireEvent.press(screen.getByText('Volver al periodo activo'));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('hides "Volver al periodo activo" on the active period', async () => {
    await render(<PeriodSelector periods={[june, may]} value={june} onChange={jest.fn()} />);

    await fireEvent.press(screen.getByLabelText(/Cambiar periodo/));
    expect(screen.queryByText('Volver al periodo activo')).toBeNull();
  });

  it('shows a disabled "Sin periodos" trigger when none are loaded', async () => {
    await render(<PeriodSelector periods={[]} value={null} onChange={jest.fn()} />);

    expect(screen.getByText('Sin periodos')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Sin periodos'));
    expect(screen.queryByText('Cada presupuesto pertenece a un periodo.')).toBeNull();
  });
});
