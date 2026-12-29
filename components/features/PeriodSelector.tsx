/**
 * PeriodSelector — row showing the selected budgeting period, opening a sheet
 * to pick another one. Ported from `PeriodSelector`/`PeriodSheet` in
 * `design/src/periods.jsx`.
 */
import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Button, Icon, IconTile, Pill, Sheet, Text, cn } from '@/components/ui';
import { useTheme } from '@/styles/useTheme';
import type { PeriodType } from '@/types/PeriodType';
import { formatPeriod } from '@/utils/formatting';
import { budgetCountLabel, periodStatus } from '@/utils/periods';

export interface PeriodSelectorProps {
  periods: PeriodType[];
  /** The selected period, or null when none is loaded (e.g. offline). */
  value: PeriodType | null;
  /** Called with the picked period id. */
  onChange: (id: number) => void;
  /** Budgets per period id, shown under each option. */
  counts?: Record<number, number>;
  /** Opens the periods management screen; the "Administrar periodos" button only shows when given. */
  onManage?: () => void;
}

/** Option count above which the sheet gets a fixed height and scrolls. */
const SCROLL_THRESHOLD = 6;

/** Share of the safe-area height a scrolling sheet takes. */
const SHEET_HEIGHT_RATIO = 0.75;

/** Period picker backed by a bottom sheet. */
export function PeriodSelector({ periods, value, onChange, counts = {}, onManage }: PeriodSelectorProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const scrolls = periods.length > SCROLL_THRESHOLD;
  const active = periods.find((p) => p.is_active);

  /** Picks a period and closes the sheet. */
  const pick = (id: number) => {
    onChange(id);
    setOpen(false);
  };

  /** Renders one option of the sheet. */
  const option = (period: PeriodType) => {
    const on = period.id === value?.id;
    const status = periodStatus(period, periods);
    return (
      <Pressable
        key={period.id}
        onPress={() => pick(period.id)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        className={cn(
          'flex-row items-center gap-3 rounded-inner border p-3',
          on ? 'border-primary bg-primary-soft' : 'border-border-2 bg-card'
        )}
      >
        <View
          className={cn(
            'h-[22px] w-[22px] items-center justify-center rounded-full border-2',
            on ? 'border-primary bg-primary' : 'border-border-2'
          )}
        >
          {on ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="text-[14.5px] font-display">{formatPeriod(period.start_date, period.end_date)}</Text>
          <Text className="text-[12.5px] font-semi text-muted">{budgetCountLabel(counts[period.id] ?? 0)}</Text>
        </View>
        <Pill tone={status.tone}>{status.label}</Pill>
      </Pressable>
    );
  };

  const list = <View className="gap-1.5">{periods.map(option)}</View>;
  const status = value ? periodStatus(value, periods) : null;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={!value}
        accessibilityRole="button"
        accessibilityLabel={
          value
            ? `Periodo: ${formatPeriod(value.start_date, value.end_date)}, ${status?.label}. Cambiar periodo`
            : 'Sin periodos'
        }
        className="w-full flex-row items-center gap-2.5 rounded-inner border border-border-2 bg-card px-3 py-2.5 shadow-soft active:opacity-80"
      >
        <IconTile icon="cal" size={34} bg={value ? t.primarySoft : t.card2} color={value ? t.primary : t.muted} />
        <View className="min-w-0 flex-1">
          <Text className="text-[11.5px] font-strong text-muted">Periodo</Text>
          <Text className="text-[14.5px] font-display text-text" numberOfLines={1}>
            {value ? formatPeriod(value.start_date, value.end_date) : 'Sin periodos'}
          </Text>
        </View>
        {status ? <Pill tone={status.tone}>{status.label}</Pill> : null}
        {value ? <Icon name="chevd" size={17} color={t.muted} /> : null}
      </Pressable>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Elegir periodo"
        snapPoints={scrolls ? [Math.round((height - insets.top - insets.bottom) * SHEET_HEIGHT_RATIO)] : undefined}
      >
        <View className={cn('gap-3.5', scrolls && 'flex-1')}>
          {scrolls ? (
            <BottomSheetScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {list}
            </BottomSheetScrollView>
          ) : (
            list
          )}
          <Text className="text-[12px] font-strong leading-[17px] text-muted">
            Cada presupuesto pertenece a un periodo. Cambiarlo actualiza Inicio, Movimientos y Presupuestos.
          </Text>
          {active && value?.id !== active.id ? (
            <Button variant="text" block onPress={() => pick(active.id)}>
              Volver al periodo activo
            </Button>
          ) : null}
          {onManage ? (
            <Button
              variant="text"
              icon="settings"
              block
              onPress={() => {
                setOpen(false);
                onManage();
              }}
            >
              Administrar periodos
            </Button>
          ) : null}
        </View>
      </Sheet>
    </>
  );
}

export default PeriodSelector;
