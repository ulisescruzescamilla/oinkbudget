import type { PeriodType } from '@/types/PeriodType';

/** Visual status of a period: its label and `Pill` tone. */
export interface PeriodStatus {
  label: 'Activo' | 'Cerrado' | 'Próximo';
  tone: 'primary' | 'muted';
}

/**
 * Status of a period relative to the active one: the active period is
 * "Activo", one that ended before the active one started is "Cerrado", and
 * any other is "Próximo". Ported from `periodStatus` in `design/src/periods.jsx`.
 *
 * @param period - Period to describe
 * @param periods - All known periods, used to find the active one
 */
export function periodStatus(period: PeriodType, periods: PeriodType[]): PeriodStatus {
  if (period.is_active) return { label: 'Activo', tone: 'primary' };
  const active = periods.find((p) => p.is_active);
  const reference = active ? active.start_date : period.start_date;
  return period.end_date < reference
    ? { label: 'Cerrado', tone: 'muted' }
    : { label: 'Próximo', tone: 'muted' };
}

/**
 * Describes how many budgets a period holds: "Sin presupuestos",
 * "1 presupuesto" or "N presupuestos".
 *
 * @param count - Number of budgets
 */
export function budgetCountLabel(count: number): string {
  if (count === 0) return 'Sin presupuestos';
  return count === 1 ? '1 presupuesto' : `${count} presupuestos`;
}
