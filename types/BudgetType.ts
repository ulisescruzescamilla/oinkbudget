import { CategoryType } from '@/types/CategoryType';

export type BudgetPeriodType = 'biweekly' | 'weekly' | 'monthly' | 'yearly';

export interface BudgetType {
  id: number | null;
  /** Client-generated UUID, set when the record originated (or was edited) offline. Used as the local sync key until `id` is assigned by the server. */
  client_id?: string;
  name: string;
  max_limit: number; // maximum limit $ for the budget
  expense_amount?: number; // total spent amount, dynamic calculated
  percentage_value: number; // percentage value based on max_limit of account
  start_date?: Date;
  end_date?: Date;
  is_recurrent: boolean; // whether the budget renews automatically each period
  period: BudgetPeriodType; // renewal cadence, only meaningful when is_recurrent is true
  /** Period the budget belongs to; null when it isn't linked to any. */
  period_id?: number | null;
  category_id?: number | null;
  category?: CategoryType; // embedded from API GET response
}
