import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { periodService, type PeriodPayload } from '@/services/periodService';
import type { PeriodType } from '@/types/PeriodType';
import type { AppError, FieldErrors } from '@/utils/errorHandler';

/** Id of the period the user picked; shared by every `usePeriods` instance so all tabs show the same period. */
let pickedPeriodId: number | undefined;
const pickedListeners = new Set<() => void>();

/**
 * Stores the shared picked period and notifies subscribers.
 *
 * @param id - Period identifier, or undefined to go back to the active period
 */
function setPickedPeriod(id: number | undefined) {
  pickedPeriodId = id;
  pickedListeners.forEach((l) => l());
}

/**
 * Subscribes to changes of the shared picked period.
 *
 * @param listener - Called after every change
 * @returns Unsubscribe function
 */
function subscribePicked(listener: () => void) {
  pickedListeners.add(listener);
  return () => { pickedListeners.delete(listener); };
}

/**
 * Loads the budgeting periods and owns which one is selected (the selection is shared by all instances, so Inicio, Movimientos and Presupuestos stay in sync). The active
 * period is selected until the user picks another; with no periods loaded
 * (e.g. offline, periods have no local cache) the selection is null and
 * budgets are not filtered. Also exposes create/update/remove, which surface
 * 422 validation errors in `fieldErrors`.
 */
export function usePeriods() {
  const [periods, setPeriods] = useState<PeriodType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  /** Per-field validation errors from the last failed mutation (422 response). */
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | null>(null);
  /** Id of the period the user picked; `undefined` until they do. Shared across screens. */
  const picked = useSyncExternalStore(subscribePicked, () => pickedPeriodId, () => pickedPeriodId);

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

  /** Clears errors. Call when closing the form to reset stale errors. */
  const clearFieldErrors = useCallback(() => {
    setFieldErrors(null);
    setError(null);
  }, []);

  /**
   * Runs a mutation, then reloads the list (activating a period deactivates
   * another). Records failures in `error`/`fieldErrors`.
   *
   * @returns The mutation's result, or undefined on error
   */
  const mutate = async <T,>(run: () => Promise<T>): Promise<T | undefined> => {
    setLoading(true);
    setError(null);
    setFieldErrors(null);
    try {
      const result = await run();
      setPeriods(await periodService.getAll());
      return result;
    } catch (err) {
      console.error(err);
      setError(err as AppError);
      setFieldErrors((err as AppError).fieldErrors ?? null);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Creates a period.
   *
   * @param payload - Dates and active flag
   * @returns The created period, or undefined on error
   */
  const createPeriod = (payload: PeriodPayload) => mutate(() => periodService.create(payload));

  /**
   * Updates a period.
   *
   * @param id - Period identifier
   * @param payload - New dates and active flag
   * @returns The updated period, or undefined on error
   */
  const updatePeriod = (id: number, payload: PeriodPayload) => mutate(() => periodService.update(id, payload));

  /**
   * Deletes a period.
   *
   * @param id - Period identifier
   * @returns Whether the delete succeeded
   */
  const removePeriod = async (id: number): Promise<boolean> =>
    (await mutate(async () => { await periodService.remove(id); return true; })) ?? false;

  // A picked period that no longer exists falls back to the active one.
  const selected = periods.find((p) => p.id === picked) ?? periods.find((p) => p.is_active) ?? null;

  return {
    periods, selected, select: setPickedPeriod, loading, error, fieldErrors, refresh,
    clearFieldErrors, createPeriod, updatePeriod, removePeriod,
  };
}
