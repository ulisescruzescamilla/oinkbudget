/**
 * AllocationBar — how the monthly income is split across budgets.
 * Ported from the allocation card in `design/src/budgets.jsx`. Uses each budget's
 * `percentage_value` (out of 100%); the remainder is shown as "Sin asignar".
 * The API has no monthly income, so the unassigned share is shown as a
 * percentage where the design shows an amount.
 */
import { View } from 'react-native';
import { Icon, StackedBar, Text } from '@/components/ui';
import { BudgetType } from '@/types/BudgetType';
import { cashFormatRounded } from '@/utils/formatting';
import { useTheme } from '@/styles/useTheme';

export interface AllocationBarProps {
  budgets: BudgetType[];
}

/** Resolves a budget's swatch color from its API category, with a neutral fallback. */
function budgetColor(b: BudgetType): string {
  return b.category?.color ?? '#8C8C9E';
}

/** Stacked allocation bar + legend. */
export function AllocationBar({ budgets }: AllocationBarProps) {
  const t = useTheme();
  const allocated = budgets.reduce((s, b) => s + (b.percentage_value || 0), 0);
  const unallocated = Math.max(0, 100 - allocated);
  const total = budgets.reduce((s, b) => s + (Number(b.max_limit) || 0), 0);

  const segments = [
    ...budgets.map((b) => ({ key: String(b.id), name: b.name, amount: b.max_limit, pct: b.percentage_value || 0, color: budgetColor(b) })),
    ...(unallocated > 0 ? [{ key: 'unassigned', name: 'Sin asignar', amount: null, pct: unallocated, color: t.ringTrack }] : []),
  ];

  return (
    <View>
      <View className="flex-row items-baseline gap-2">
        <Text className="font-display text-[30px] tracking-tight">{cashFormatRounded(total)}</Text>
        <Text className="text-[13px] font-strong text-faint">asignados</Text>
      </View>

      <StackedBar segments={segments} className="my-3.5" />

      <View className="gap-2.5">
        {segments.map((s) => (
          <View key={s.key} className="flex-row items-center gap-2.5">
            <View style={{ width: 11, height: 11, borderRadius: 4, backgroundColor: s.color }} />
            <Text className="flex-1 font-strong text-[13px]">{s.name}</Text>
            {s.amount !== null ? (
              <Text className="font-strong text-[13px] text-muted">{cashFormatRounded(s.amount)}</Text>
            ) : null}
            <Text className="w-[38px] text-right text-[12px] font-strong text-faint">{Math.round(s.pct)}%</Text>
          </View>
        ))}
      </View>

      {Math.round(unallocated) > 0 ? (
        <View className="mt-3.5 flex-row items-center gap-2 rounded-inner bg-primary-soft px-[13px] py-[11px]">
          <Icon name="bolt" size={18} strokeWidth={2.2} color={t.primary} />
          <Text className="flex-1 font-strong text-[13px] text-primary">
            Tienes {Math.round(unallocated)}% sin asignar en este periodo.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default AllocationBar;
