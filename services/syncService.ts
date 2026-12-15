import type { CategoryType } from '@/types/CategoryType';
import { AppError, isNetworkError } from '@/utils/errorHandler';
import { formatApiDate, formatApiDateTime, parseApiDate } from '@/utils/formatting';
import { isOnline, recordApiOutcome, subscribeNetwork } from '@/utils/networkStatus';
import { getToken } from '@/utils/tokenStorage';
import * as accountRepository from '@/database/accountRepository';
import * as budgetRepository from '@/database/budgetRepository';
import * as balanceRepository from '@/database/balanceRepository';
import { syncQueueRepository } from '@/database/syncQueueRepository';
import { notify } from '@/utils/notifications';

/** Replays every pending queued write against the API, in dependency order. No-ops if already syncing, offline or signed out. */
export async function runSync(): Promise<{ succeeded: number; failed: number }> {
  if (isSyncing || !isOnline()) return { succeeded: 0, failed: 0 };

  isSyncing = true;
  if (!(await getToken())) {
    isSyncing = false;
    return { succeeded: 0, failed: 0 };
  }
  await notify();

  let succeeded = 0;
  let lastError: string | undefined;

  const items = await syncQueueRepository.getPending();
  for (const item of items) {
    try {
      await syncItem(item);
      succeeded++;
    } catch (err) {
      const appErr = err as AppError;
      if ((appErr.status as number) === 401) {
        // The session ended, the item itself is fine: keep it for after the next login.
        await syncQueueRepository.markPending(item.id);
        break;
      }
      const message = appErr.message ?? String(err);
      await syncQueueRepository.markFailed(item.id, message);
      lastError = message;
    }
  }

  isSyncing = false;

  recordApiOutcome(!!succeeded);
  return { succeeded, failed: items.length - succeeded };
}

/** Uploads queued writes and then refreshes the local mirror, in the background. */
export function syncNow(): void {
  void runSync()
    .then(refreshLocalMirror)
    .catch((err) => console.error('[sync] background sync failed', err));
}

/** Wires reconnect-triggered and periodic sync attempts. Call once at app startup; returns a teardown function. */
export function initAutoSync(): () => void {
  const unsubscribeNet = subscribeNetwork((online) => {
    if (online) syncNow();
  });
  const interval = setInterval(() => {
    if (isOnline()) syncNow();
  }, 5 * 60 * 1000);
  return () => {
    clearInterval(interval);
    unsubscribeNet();
  };
}

/** Syncs a single queued item. */
async function syncItem(item: { id: string; type: string; payload: any }): Promise<void> {
  const { type, payload } = item;

  switch (type) {
    case 'account': {
      const { name, amount, type: accountType, hidden } = payload;
      await accountRepository.upsert({ name, amount, type: accountType as 'cash' | 'debit_card' | 'credit_card', hidden });
      break;
    }
    case 'budget': {
      const { name, max_limit, expense_amount, percentage_value, color, start_date, end_date } = payload;
      await budgetRepository.upsert({ name, max_limit, expense_amount, percentage_value, color, start_date, end_date });
      break;
    }
    case 'expense': {
      const { amount, description, account_id, budget_id, category_id } = payload;
      await expenseRepository.upsert({ amount, description, account_id, budget_id, category_id });
      break;
    }
    case 'income': {
      const { amount, description, account_id, category_id } = payload;
      await incomeRepository.upsert({ amount, description, account_id, category_id });
      break;
    }
    case 'balance': {
      const { amount, type, current_balance, budget_name, account_name, created_at } = payload;
      await balanceRepository.upsert({ amount, type, current_balance, budget_name, account_name, created_at });
      break;
    }
  }
}

/** Refreshes the local mirror from the API. */
async function refreshLocalMirror(): Promise<void> {
  if (!(await getToken())) return;
  try {
    const [accountsRes, budgetsRes, balancesRes] = await Promise.all([
      apiClient.get<ApiAccount[]>('/accounts'),
      apiClient.get<ApiBudget[]>('/budgets'),
      apiClient.get<ApiBalance[]>('/balances'),
    ]);

    await accountRepository.replaceAllFromServer(accountsRes.data.map(toAccountType));
    await budgetRepository.replaceAllFromServer(budgetsRes.data.map(toBudgetType));
    await balanceRepository.replaceAllFromServer(balancesRes.data.map(toBalanceType));
  } catch (err) {
    if ((err as AppError).status === 401) return;
    if (!isNetworkError(err as AppError)) throw err;
    recordApiOutcome(false);
  }
}
