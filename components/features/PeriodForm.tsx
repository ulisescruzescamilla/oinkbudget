/**
 * PeriodForm — create/edit a budgeting period: start and end dates, the
 * "Periodo activo" switch and delete. Ported from `PeriodForm` in
 * `design/src/periods.jsx`. The active period is locked: it can only be
 * replaced by activating another one, and cannot be deleted.
 */
import { useState } from 'react';
import { View } from 'react-native';
import { askConfirm, Button, Icon, Switch, Text } from '@/components/ui';
import { DateField } from '@/components/features/DateField';
import { useTheme } from '@/styles/useTheme';
import type { PeriodType } from '@/types/PeriodType';
import { FieldErrors, getFieldError } from '@/utils/errorHandler';
import { formatPeriod } from '@/utils/formatting';
import { defaultPeriodRange, periodOverlap } from '@/utils/periods';
import type { PeriodPayload } from '@/services/periodService';

export interface PeriodFormProps {
  /** Period being edited; omit to create a new one. */
  period?: PeriodType | null;
  /** Every existing period, used to reject overlaps. */
  periods: PeriodType[];
  /** Budgets the edited period holds, mentioned in the delete confirmation. */
  budgetCount?: number;
  /** Saves the payload; resolves to a truthy value on success. */
  onSubmit: (payload: PeriodPayload) => Promise<unknown>;
  /** Deletes the edited period; resolves to whether it succeeded. */
  onDelete?: () => Promise<boolean>;
  /** Closes the form after a successful save or delete. */
  onDone: () => void;
  fieldErrors?: FieldErrors | null;
  errorMessage?: string | null;
  loading?: boolean;
}

/** Period create/edit form. */
export function PeriodForm({
  period, periods, budgetCount = 0, onSubmit, onDelete, onDone, fieldErrors, errorMessage, loading,
}: PeriodFormProps) {
  const t = useTheme();
  const initial = period ? { start: period.start_date, end: period.end_date } : defaultPeriodRange(periods);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [active, setActive] = useState(period?.is_active ?? false);
  const [endError, setEndError] = useState<string | undefined>();
  const locked = !!period?.is_active;

  const startError = getFieldError(fieldErrors ?? undefined, 'start_date');
  const apiEndError = getFieldError(fieldErrors ?? undefined, 'end_date');
  const shownEnd = endError ?? apiEndError;
  const generic = !startError && !shownEnd ? errorMessage : undefined;

  /** Validates (end ≥ start, no overlap) and saves. */
  const submit = async () => {
    let message: string | undefined;
    if (end < start) message = 'La fecha final debe ser igual o posterior al inicio';
    else {
      const overlap = periodOverlap(start, end, periods, period?.id);
      if (overlap) message = `Se cruza con el periodo ${formatPeriod(overlap.start_date, overlap.end_date)}`;
    }
    setEndError(message);
    if (message) return;
    const saved = await onSubmit({ start_date: start, end_date: end, is_active: active });
    if (saved) onDone();
  };

  /** Asks for confirmation, then deletes the period. */
  const confirmDelete = () => {
    if (!period || !onDelete) return;
    askConfirm({
      title: `¿Eliminar el periodo ${formatPeriod(period.start_date, period.end_date)}?`,
      message:
        budgetCount > 0
          ? `También se eliminarán sus ${budgetCount} ${budgetCount === 1 ? 'presupuesto' : 'presupuestos'}. Tus movimientos se conservan. Esta acción no se puede deshacer.`
          : 'Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar periodo',
      onConfirm: async () => {
        if (await onDelete()) onDone();
      },
    });
  };

  return (
    <View className="gap-4">
      <View>
        <DateField label="Fecha de inicio" value={start} onChange={(d) => { setStart(d); setEndError(undefined); }} presets={false} />
        {startError ? <Text className="mt-1 text-[12.5px] font-strong text-expense">{startError}</Text> : null}
      </View>
      <View>
        <DateField label="Fecha final" value={end} onChange={(d) => { setEnd(d); setEndError(undefined); }} presets={false} minimumDate={start} />
        {shownEnd ? <Text className="mt-1 text-[12.5px] font-strong text-expense">{shownEnd}</Text> : null}
      </View>

      <View className="flex-row items-center gap-3 rounded-inner border border-border-2 bg-card p-3">
        <View className="h-9 w-9 items-center justify-center rounded-[11px] bg-primary-soft">
          <Icon name="bolt" size={19} strokeWidth={2.2} color={t.primary} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-[14.5px] font-strong">Periodo activo</Text>
          <Text className="text-[12.5px] font-semi text-muted">
            {locked
              ? 'Es el periodo activo. Para cambiarlo, activa otro periodo.'
              : 'Al activarlo, el periodo activo actual se desactiva.'}
          </Text>
        </View>
        <Switch value={active} onValueChange={setActive} disabled={locked} accessibilityLabel="Periodo activo" />
      </View>

      {generic ? <Text className="text-[12.5px] font-strong text-expense">{generic}</Text> : null}

      <View className="gap-1">
        <Button icon="check" block size="lg" onPress={submit} disabled={loading}>
          {period ? 'Guardar cambios' : 'Crear periodo'}
        </Button>
        {period && !locked && onDelete ? (
          <Button variant="danger-soft" icon="trash" block onPress={confirmDelete} disabled={loading}>
            Eliminar periodo
          </Button>
        ) : null}
      </View>
    </View>
  );
}

export default PeriodForm;
