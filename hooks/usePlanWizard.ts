import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { usePeriods } from '@/hooks/usePeriods';
import { useRecurrentBudgets } from '@/hooks/useRecurrentBudgets';
import { wizardService } from '@/services/wizardService';
import { isDefaultCategory } from '@/styles/categories';
import { AccountType } from '@/types/AccountType';
import { PlanRowType, PlanSplitMode } from '@/types/PlanType';
import type { AppError } from '@/utils/errorHandler';
import { clampRowAmount, suggestSplit } from '@/utils/plan';

/** Index of each wizard screen, in order. */
export const PLAN_STEP = { period: 0, income: 1, split: 2, done: 3 } as const;

/** Stable key for an account, whether or not it has synced yet. */
const accountKey = (a: AccountType): string => (a.id != null ? String(a.id) : a.client_id ?? a.name);

/** Until the user picks one: the active period, else the newest. */
const period = (
  periods: any[],
  pickedPeriodId: number | null,
): any | null => {
  return (
    periods.find((p) => p.id === pickedPeriodId) ??
    periods.find((p) => p.is_active) ??
    [...periods].sort((a, b) => b.start_date.getTime() - a.start_date.getTime())[0] ??
    null
  );
};

/**
 * State and actions for the plan wizard: the answers to each step, the split
 * of the income across recurrent budgets (`/recurrent-budgets`), and `submit`,
 * which sends the whole plan in one request (`POST /wizard-budget`).
 */
export function usePlanWizard() {
  const { accounts, refresh: refreshAccounts } = useAccounts();
  const { categories } = useCategories();
  const periodsApi = usePeriods();
  const { periods } = periodsApi;
  const {
    recurrentBudgets,
    loading: recurrentBudgetsLoading,
    error: recurrentBudgetsError,
    refresh: refreshRecurrentBudgets,
  } = useRecurrentBudgets();

  const [step, setStep] = useState<number>(PLAN_STEP.period);
  // Local to the wizard: picking here does not change the period shown in the tabs.
  const [pickedPeriodId, setPeriodId] = useState<number | null>(null);
  const [pickedAccountKey, setPickedAccountKey] = useState<string | null>(null);
  const [income, setIncomeState] = useState(0);
  const [mode, setMode] = useState<PlanSplitMode>('amt');
  const [rows, setRows] = useState<PlanRowType[]>([]);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => { refreshAccounts(); }, [refreshAccounts]);

  // Until the user picks one, or if the picked one is gone: the first.
  const visibleAccounts = useMemo(
    () => accounts.filter((a) => !a.hidden && a.id != null),
    [accounts],
  );
  const accountsTotal = useMemo(
    () => visibleAccounts.reduce((sum, a) => sum + Number(a.amount), 0),
    [visibleAccounts],
  );
  // Until the user picks one, or if the picked one is gone: the first.
  const incomeAccount =
    visibleAccounts.find((a) => accountKey(a) === pickedAccountKey) ??
    visibleAccounts[0] ??
    null;

  /** Picks the account the income lands in. */
  const setIncomeAccount = (account: AccountType) =>
    setPickedAccountKey(accountKey(account));

  /** Advances one step; leaving the split step saves the plan first. */
  const next = async () => {
    if (!canContinue || saving) return;
    // First arrival at the split: start from the suggested one.
    if (step === PLAN_STEP.income && rows.length === 0) setRows(suggestSplit(income, recurrentBudgets));
    setStep((s) => s + 1);
    // The load made on opening the wizard failed or has not answered: try again.
    if (step === PLAN_STEP.income && recurrentBudgets.length === 0) await reloadRecurrentBudgets();
  };

  /**
   * Sends the whole plan in one request (`POST /wizard-budget`).
   */
  const submit = async (): Promise<boolean> => {
    setSaving(true);
    setSubmitError(null);
    try {
      const period =
        periods.find((p) => p.id === pickedPeriodId) ??
        periods.find((p) => p.is_active) ??
        [...periods].sort((a, b) => b.start_date.getTime() - a.start_date.getTime())[0] ??
        null;
      const category = categories.find((c) => c.type === 'income' && !isDefaultCategory(c.name));
      await wizardService.create({
        period_id: period?.id,
        income: {
          amount: income,
          account_id: incomeAccount?.id ?? null,
          category_id: category?.id ?? null,
          description: 'Ingreso del plan',
          created_at: new Date(),
        },
        budgets: rows
          .filter((r) => r.amount > 0)
          .map((r) => ({ recurrent_budget_id: r.recurrent_budget_id, max_limit: r.amount })),
      });
      return true;
    } catch (err) {
      console.error(err);
      // A rejected plan carries the server's reason; anything else gets the generic text.
      const { status, message } = err as AppError;
      setSubmitError(
        status === 422 ? message : 'No se pudo guardar tu plan. Revisa tu conexión e inténtalo de nuevo.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  /**
   * Loads the recurrent budgets again and seeds the split with the suggestion,
   * unless the user already has rows.
   */
  const reloadRecurrentBudgets = async () => {
    const list = await refreshRecurrentBudgets();
    setRows((rs) => (rs.length === 0 ? suggestSplit(income, list) : rs));
  };

  const canContinue =
    step === PLAN_STEP.period ? true
      : step === PLAN_STEP.income ? income > 0 && !!incomeAccount
        : step === PLAN_STEP.split ? rows.some((r) => r.amount > 0)
          : true;

  const back = () => setStep((s) => Math.max(PLAN_STEP.period, s - 1));

  return {
    step,
    period,
    setPeriodId,
    periodsApi,
    accountsTotal,
    accounts: visibleAccounts,
    incomeAccount,
    setIncomeAccount,
    income,
    setIncome,
    mode,
    setMode,
    rows,
    recurrentBudgets,
    recurrentBudgetsLoading,
    recurrentBudgetsError,
    reloadRecurrentBudgets,
    setRowAmount,
    removeRow,
    addRow,
    applySuggestion,
    clearAmounts,
    canContinue,
    saving,
    submitError,
    back,
    next,
  };
}