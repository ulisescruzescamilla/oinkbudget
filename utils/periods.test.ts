import type { PeriodType } from '@/types/PeriodType';
import { budgetCountLabel, defaultPeriodRange, periodOverlap, periodStatus } from './periods';

const period = (id: number, month: number, is_active = false): PeriodType => ({
  id,
  start_date: new Date(2026, month, 1),
  end_date: new Date(2026, month, 28),
  is_active,
});
const past = period(1, 4);
const current = period(2, 5, true);
const next = period(3, 6);
const all = [past, current, next];

describe('periodStatus', () => {
  it('marks the active period', () => {
    expect(periodStatus(current, all)).toEqual({ label: 'Activo', tone: 'primary' });
  });
  it('marks earlier periods as closed', () => {
    expect(periodStatus(past, all).label).toBe('Cerrado');
  });
  it('marks later periods as upcoming', () => {
    expect(periodStatus(next, all).label).toBe('Próximo');
  });
  it('treats a period as upcoming when none is active', () => {
    expect(periodStatus(past, [past, next]).label).toBe('Próximo');
  });
});

describe('budgetCountLabel', () => {
  it('pluralizes', () => {
    expect(budgetCountLabel(0)).toBe('Sin presupuestos');
    expect(budgetCountLabel(1)).toBe('1 presupuesto');
    expect(budgetCountLabel(4)).toBe('4 presupuestos');
  });
});

describe('periodOverlap', () => {
  it('finds a period whose dates cross the range', () => {
    expect(periodOverlap(new Date(2026, 5, 20), new Date(2026, 6, 5), all)).toBe(current);
  });
  it('ignores the period being edited', () => {
    expect(periodOverlap(new Date(2026, 5, 2), new Date(2026, 5, 10), all, current.id)).toBeUndefined();
  });
  it('returns undefined for a free range', () => {
    expect(periodOverlap(new Date(2026, 7, 1), new Date(2026, 7, 10), all)).toBeUndefined();
  });
});

describe('defaultPeriodRange', () => {
  it('starts the day after the latest period and lasts 30 days', () => {
    const { start, end } = defaultPeriodRange(all);
    expect(start).toEqual(new Date(2026, 6, 29));
    expect(end).toEqual(new Date(2026, 7, 27));
  });
});
