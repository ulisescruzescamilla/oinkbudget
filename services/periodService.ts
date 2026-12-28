import apiClient from '@/api/client';
import type { PeriodType } from '@/types/PeriodType';
import { parseApiDate } from '@/utils/formatting';

/** Raw shape returned by the API (dates are Y-m-d strings). */
type ApiPeriod = {
  id: number | string;
  start_date: string;
  end_date: string;
  is_active: boolean;
};

const toPeriodType = (p: ApiPeriod): PeriodType => ({
  id: Number(p.id),
  start_date: parseApiDate(p.start_date)!,
  end_date: parseApiDate(p.end_date)!,
  is_active: p.is_active,
});

export const periodService = {
  /** Returns all periods, most recent first. Requires connectivity: periods have no local cache. */
  async getAll(): Promise<PeriodType[]> {
    const { data } = await apiClient.get<ApiPeriod[]>('/periods');
    return data.map(toPeriodType);
  },
};
