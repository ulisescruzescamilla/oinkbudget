/**
 * PeriodsScreen — period list with create/edit/delete. Ported from `Periods`
 * in `design/src/periods.jsx`, wired to the `usePeriods` API hook. Opened from
 * the "Administrar periodos" button of the period sheet.
 */
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, Icon, IconTile, Pill, Sheet, Text } from '@/components/ui';
import { EmptyState, notifySuccess, PeriodForm } from '@/components/features';
import { ScreenLayout } from '@/navigation/ScreenLayout';
import { usePeriods } from '@/hooks/usePeriods';
import { budgetService } from '@/services/budgetService';
import type { PeriodPayload } from '@/services/periodService';
import { useTheme } from '@/styles/useTheme';
import type { PeriodType } from '@/types/PeriodType';
import { formatPeriod } from '@/utils/formatting';
import { budgetCountLabel, periodStatus } from '@/utils/periods';

/** Periodos screen. */
export function PeriodsScreen() {
  const router = useRouter();
  const t = useTheme();
  const {
    periods, loading, error, fieldErrors, refresh, clearFieldErrors, createPeriod, updatePeriod, removePeriod,
  } = usePeriods();
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PeriodType | null>(null);
  // Bumped on every open so the form remounts with fresh values.
  const [formKey, setFormKey] = useState(0);

  /** Reloads the per-period budget counts (local mirror, no network). */
  const refreshCounts = useCallback(() => {
    budgetService.countByPeriod().then(setCounts).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { refreshCounts(); }, [refreshCounts]));

  const sorted = [...periods].sort((a, b) => b.start_date.getTime() - a.start_date.getTime());

  const openForm = (p: PeriodType | null) => {
    setEditing(p);
    clearFieldErrors();
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };
  const closeForm = () => { setFormOpen(false); clearFieldErrors(); };

  /** Saves the form's period and confirms the change. */
  const submit = async (payload: PeriodPayload) => {
    const saved = await (editing ? updatePeriod(editing.id, payload) : createPeriod(payload));
    if (saved) {
      notifySuccess({
        title: editing ? 'Periodo actualizado' : 'Periodo creado',
        subtitle: formatPeriod(saved.start_date, saved.end_date),
      });
    }
    return saved;
  };

  /** Deletes the edited period and confirms it. */
  const remove = async () => {
    if (!editing) return false;
    const ok = await removePeriod(editing.id);
    if (ok) {
      notifySuccess({
        title: 'Periodo eliminado',
        subtitle: formatPeriod(editing.start_date, editing.end_date),
        tone: 'expense',
      });
      refreshCounts();
    }
    return ok;
  };

  return (
    <ScreenLayout
      eyebrow="Organiza"
      title="Periodos"
      onBack={() => router.back()}
      refreshing={loading && !formOpen}
      onRefresh={refresh}
      footer={
        <Button icon="plus" block size="lg" onPress={() => openForm(null)}>
          Nuevo periodo
        </Button>
      }
    >
      <Text className="px-1 text-[13px] font-strong leading-[18px] text-muted">
        Un periodo es un rango de fechas. Cada presupuesto pertenece a uno, y solo uno puede estar activo.
      </Text>

      {sorted.length === 0 ? (
        <Card>
          <EmptyState
            icon="cal"
            message={!formOpen && error ? error.message : 'Crea un periodo para organizar tus presupuestos.'}
          />
        </Card>
      ) : (
        <Card flush className="py-1">
          {sorted.map((p, i) => {
            const status = periodStatus(p, periods);
            const range = formatPeriod(p.start_date, p.end_date);
            return (
              <Pressable
                key={p.id}
                onPress={() => openForm(p)}
                accessibilityRole="button"
                accessibilityLabel={`Editar periodo ${range}, ${status.label}`}
                className={`flex-row items-center gap-3 px-4 py-[11px] active:bg-card-2 ${i > 0 ? 'border-t border-border' : ''}`}
              >
                <IconTile icon="cal" bg={t.primarySoft} color={t.primary} />
                <View className="min-w-0 flex-1">
                  <Text className="font-strong text-[14.5px]" numberOfLines={1}>{range}</Text>
                  <Text className="mt-px text-[12.5px] font-semi text-muted">{budgetCountLabel(counts[p.id] ?? 0)}</Text>
                </View>
                <Pill tone={status.tone}>{status.label}</Pill>
                <Icon name="chev" size={18} color={t.faint} />
              </Pressable>
            );
          })}
        </Card>
      )}

      <Sheet open={formOpen} onClose={closeForm} title={editing ? 'Editar periodo' : 'Nuevo periodo'}>
        <PeriodForm
          key={formKey}
          period={editing}
          periods={periods}
          budgetCount={editing ? counts[editing.id] ?? 0 : 0}
          onSubmit={submit}
          onDelete={remove}
          onDone={closeForm}
          fieldErrors={fieldErrors}
          errorMessage={error?.message}
          loading={loading}
        />
      </Sheet>
    </ScreenLayout>
  );
}

export default PeriodsScreen;
