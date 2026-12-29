import apiClient from '@/api/client';
import type { PeriodType } from '@/types/PeriodType';
import { AppError, isNetworkError } from '@/utils/errorHandler';
import { formatApiDate, parseApiDate } from '@/utils/formatting';
import { isOnline, recordApiOutcome } from '@/utils/networkStatus';

/** Raw shape returned by the API (dates are Y-m-d strings). */
type ApiPeriod = {
  id: number | string;
  start_date: string;
  end_date: string;
  is_active: boolean;
};

/** Fields required to create or update a period. */
export type PeriodPayload = Omit<PeriodType, 'id'>;

const toPeriodType = (p: ApiPeriod): PeriodType => ({
  id: Number(p.id),
  start_date: parseApiDate(p.start_date)!,
  end_date: parseApiDate(p.end_date)!,
  is_active: p.is_active,
});

/** Serializes a payload for the API, dates as Y-m-d. */
const toApiPayload = (p: PeriodPayload) => ({
  start_date: formatApiDate(p.start_date),
  end_date: formatApiDate(p.end_date),
  is_active: p.is_active,
});

/**
 * Rejects when the device is offline. Periods have no local cache or offline
 * queue, so every call needs the API.
 */
function requireOnline(): void {
  if (!isOnline()) {
    throw { message: 'Se requiere conexión a internet para ver y modificar periodos' } as AppError;
  }
}

export const periodService = {
  /** Returns all periods, most recent first. Requires connectivity: periods have no local cache. */
  async getAll(): Promise<PeriodType[]> {
    const { data } = await apiClient.get<ApiPeriod[]>('/periods');
    return data.map(toPeriodType);
  },

  /**
   * Creates a period. Requires connectivity. A 422 surfaces field errors
   * keyed `start_date` and `end_date`.
   *
   * @param payload - Period data to create
   */
  async create(payload: PeriodPayload): Promise<PeriodType> {
    requireOnline();
    try {
      const { data } = await apiClient.post<ApiPeriod>('/periods', toApiPayload(payload));
      recordApiOutcome(true);
      return toPeriodType(data);
    } catch (err) {
      if (isNetworkError(err as AppError)) recordApiOutcome(false);
      throw err;
    }
  },

  /**
   * Updates a period. Requires connectivity.
   *
   * @param id - Period identifier
   * @param payload - New period data
   */
  async update(id: number, payload: PeriodPayload): Promise<PeriodType> {
    requireOnline();
    try {
      const { data } = await apiClient.put<ApiPeriod>(`/periods/${id}`, toApiPayload(payload));
      recordApiOutcome(true);
      return toPeriodType(data);
    } catch (err) {
      if (isNetworkError(err as AppError)) recordApiOutcome(false);
      throw err;
    }
  },

  /**
   * Deletes a period (and its budgets, server-side). Requires connectivity.
   *
   * @param id - Period identifier
   */
  async remove(id: number): Promise<void> {
    requireOnline();
    try {
      await apiClient.delete(`/periods/${id}`);
      recordApiOutcome(true);
    } catch (err) {
      if (isNetworkError(err as AppError)) recordApiOutcome(false);
      throw err;
    }
  },
};
