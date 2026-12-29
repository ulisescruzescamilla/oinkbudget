/**
 * BudgetAccordionCard — collapsible budget row with progress and stats.
 * Ported from `design/src/budgets.jsx`.
 */
import { Pressable, View } from 'react-native';
import { Button, Card, Icon, IconTile, ProgressBar, Text, type IconName } from '@/components/ui';
import { BudgetType } from '@/types/BudgetType';
import { cashFormat } from '@/utils/formatting';
import { useTheme } from '@/styles/useTheme';

export interface BudgetAccordionCardProps {
  budget: BudgetType;
  /** Whether the card is expanded. */
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** Expandable card representing a single budget. */
export function BudgetAccordionCard({ budget, open, onToggle, onEdit, onDelete }: BudgetAccordionCardProps) {
  const t = useTheme();
  const spent = budget.expense_amount ?? 0;
  const max = budget.max_limit;
  const avail = max - spent;
  const pct = max > 0 ? Math.round((spent / max) * 100) : 0;
  const over = avail <= 0;
  const color = budget.category?.color;

  return (
    <Card flush>
      <Pressable className="flex-row items-center gap-3 px-4 py-[15px]" onPress={onToggle}>
        <IconTile
          icon={budget.category?.icon_code as IconName | undefined}
          color={color ?? t.primary}
          // 15% alpha of the category color, the design's soft tile.
          bg={color ? `${color}26` : t.primarySoft}
        />
        <View className="min-w-0 flex-1">
          <Text className="font-strong text-[14.5px]" numberOfLines={1}>
            {budget.name}
          </Text>
          <Text className="mt-0.5 text-[12.5px] font-semi text-muted">
            {cashFormat(spent)} de {cashFormat(max)}
          </Text>
        </View>
        <View className="items-end gap-1">
          <Text className="font-display text-[15px]" style={{ color: over ? t.expense : t.text }}>
            {pct}%
          </Text>
          <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
            <Icon name="chevd" size={18} color={t.faint} />
          </View>
        </View>
      </Pressable>

      <View className="px-4 pb-3.5">
        <ProgressBar value={spent} max={max} />
      </View>

      {open && (
        <View className="px-4 pb-4">
          <View className="mb-3.5 flex-row rounded-inner bg-card-2 px-1 py-3">
            {[
              { k: 'Gastado', v: cashFormat(spent), c: t.text, border: true },
              { k: 'Máximo', v: cashFormat(max), c: t.text, border: true },
              { k: 'Restante', v: over ? cashFormat(0) : cashFormat(avail), c: over ? t.expense : t.income, border: false },
            ].map((col) => (
              <View
                key={col.k}
                className="flex-1 items-center"
                style={col.border ? { borderRightWidth: 1, borderRightColor: t.border } : undefined}
              >
                <Text className="text-[12px] font-strong text-muted">{col.k}</Text>
                <Text className="mt-0.5 font-display text-[15px]" style={{ color: col.c }}>
                  {col.v}
                </Text>
              </View>
            ))}
          </View>

          <View className="gap-1">
            <Button variant="soft" icon="edit" block onPress={onEdit}>
              Editar
            </Button>
            <Button variant="text-danger" icon="trash" block onPress={onDelete}>
              Eliminar presupuesto
            </Button>
          </View>
        </View>
      )}
    </Card>
  );
}

export default BudgetAccordionCard;
