/** A budgeting period from the API (`/periods`). Budgets belong to one through `period_id`. */
export interface PeriodType {
  id: number;
  start_date: Date;
  end_date: Date;
  /** The current period. The API keeps at most one active. */
  is_active: boolean;
}
