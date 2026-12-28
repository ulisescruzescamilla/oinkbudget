import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { budgetService } from '@/services/budgetService';

/**
 * Budgets per period id, shown under each option of the period sheet. Reloads
 * whenever the screen regains focus or `deps` change.
 *
 * @param dep - Value that, when changed, reloads the counts (e.g. the loaded budgets)
 * @returns The counts keyed by period id
 */
export function usePeriodCounts(dep?: unknown): Record<number, number> {
  const [counts, setCounts] = useState<Record<number, number>>({});
  useFocusEffect(useCallback(() => {
    budgetService.countByPeriod().then(setCounts).catch(() => {});
  }, [dep]));
  return counts;
}
