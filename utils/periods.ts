import type { PeriodType } from '@/types/PeriodType';
import { formatApiDate, formatDateInAppTimeZone } from '@/utils/formatting';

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

/**
 * First period (other than `skipId`) whose dates cross [start, end].
 * Ported from `periodOverlap` in `design/src/periods.jsx`.
 *
 * @param start - Candidate start date
 * @param end - Candidate end date
 * @param periods - Existing periods
 * @param skipId - Period being edited, ignored in the check
 */
export function periodOverlap(start: Date, end: Date, periods: PeriodType[], skipId?: number): PeriodType | undefined {
  return periods.find((p) => p.id !== skipId && start <= p.end_date && end >= p.start_date);
}

/** Default length of a new period, in days. */
const DEFAULT_PERIOD_DAYS = 30;

/**
 * Suggested dates for a new period: it starts the day after the latest period
 * ends (today when there are none) and lasts 30 days.
 *
 * @param periods - Existing periods
 */
export function defaultPeriodRange(periods: PeriodType[]): { start: Date; end: Date } {
  const last = periods.reduce<PeriodType | undefined>(
    (acc, p) => (!acc || p.end_date > acc.end_date ? p : acc),
    undefined
  );
  const start = last ? new Date(last.end_date) : new Date();
  if (last) start.setDate(start.getDate() + 1);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + DEFAULT_PERIOD_DAYS - 1);
  return { start, end };
}

/**
 * Whether a movement happened inside a period (both ends inclusive). The
 * movement's day follows Mexico City's calendar; the period's dates are plain
 * calendar days.
 *
 * @param createdAt - When the movement was created
 * @param period - Period to test against
 */
export function isInPeriod(createdAt: Date, period: PeriodType): boolean {
  const day = formatDateInAppTimeZone(createdAt);
  return day >= formatApiDate(period.start_date)! && day <= formatApiDate(period.end_date)!;
}
