import apiClient from '@/api/client';
import { AppError, isNetworkError } from '@/utils/errorHandler';
import { formatApiDateTime } from '@/utils/formatting';
import { isOnline, recordApiOutcome } from '@/utils/networkStatus';
import { accountService } from './accountService';
import { budgetService } from './budgetService';

/** Everything the plan wizard saves, sent in one request. */
export interface WizardBudgetPayload {
  /** Period the budgets belong to; the server takes their dates from it. */
  period_id: number;
  income: {
    amount: number;
    account_id: number;
    category_id: number | null;
    description: string;
    created_at: Date;
  };
  /** One entry per recurrent budget with an amount. */
  budgets: { recurrent_budget_id: number; max_limit: number }[];
}

export const wizardService = {
  /**
   * Saves a plan (`POST /wizard-budget`): the server upserts the period's
   * budgets and records the income together. Requires connectivity; there is no
   * offline queue for it. Afterwards the local budget and account mirrors are
   * refreshed, ignoring failures since the plan is already saved.
   *
   * @param payload - The wizard's answers
   */
  async create(payload: WizardBudgetPayload): Promise<void> {
    if (!isOnline()) {
      throw { message: 'Se requiere conexión a internet para crear tu plan' } as AppError;
    }
    try {
      await apiClient.post('/wizard-budget', {
        ...payload,
        income: { ...payload.income, created_at: formatApiDateTime(payload.income.created_at) },
      });
      recordApiOutcome(true);
    } catch (err) {
      if (isNetworkError(err as AppError)) recordApiOutcome(false);
      throw err;
    }
    await Promise.allSettled([budgetService.getByPeriod(payload.period_id), accountService.getAll()]);
  },
};
