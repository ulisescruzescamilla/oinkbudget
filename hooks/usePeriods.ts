import { useCallback, useEffect, useState } from 'react';
import { periodService } from '@/services/periodService';
import type { PeriodType } from '@/types/PeriodType';
import type { AppError } from '@/utils/errorHandler';

/**
 * Loads the budgeting periods and owns which one is selected. The active
 * period is selected until the user picks another; with no periods loaded
 * (e.g. offline, periods have no local cache) the selection is null and
 * budgets are not filtered.
 */
export function usePeriods() {
  const [periods, setPeriods] = useState<PeriodType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  /** Id of the period the user picked; `undefined` until they do. */
  const [picked, setPicked] = useState<number | undefined>(undefined);

  /** Fetches the periods from the API, keeping the last loaded list on failure. */
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPeriods(await periodService.getAll());
    } catch (err) {
      console.error(err);
      setError(err as AppError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // A picked period that no longer exists falls back to the active one.
  const selected = periods.find((p) => p.id === picked) ?? periods.find((p) => p.is_active) ?? null;

  return { periods, selected, select: setPicked, loading, error, refresh };
}
