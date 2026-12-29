/**
 * HistoryScreen — period balance summary, filters and date-grouped movements.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { askConfirm, Card, Chip, Icon, IconButton, Pill, Text } from '@/components/ui';
import { EmptyState, ManageTxSheet, PeriodSelector, SuccessState, TransactionRow, balanceSignedAmount } from '@/components/features';
import { Sheet } from '@/components/ui';
import { ScreenLayout } from '@/navigation/ScreenLayout';
import { useQuickAdd } from '@/navigation/QuickAddProvider';
import { BalanceType } from '@/types/BalanceType';
import { cashFormat, dayInAppTimeZone, formatDateInAppTimeZone, signedCash, todayInAppTimeZone } from '@/utils/formatting';
import { useBalance } from '@/hooks/useBalance';
import { usePeriods } from '@/hooks/usePeriods';
import { usePeriodCounts } from '@/hooks/usePeriodCounts';
import { isInPeriod } from '@/utils/periods';
import { useTheme } from '@/styles/useTheme';

type RangeKey = 'all' | 'today' | 'week';
type TypeKey = 'all' | 'in' | 'out';

const RANGES: { value: RangeKey; label: string }[] = [
  { value: 'all', label: 'Todo el periodo' },
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: '7 días' },
];

/** How long the delete confirmation stays up before it closes itself. */
const SUCCESS_DELAY_MS = 900;

/** YYYY-MM-DD key for a balance row, anchored to Mexico City's calendar day. */
const dayKey = (item: BalanceType) => formatDateInAppTimeZone(item.created_at);

/** Human label for a day key ("Hoy"/"Ayer" relative to Mexico City's current date). */
function dayLabel(key: string): string {
  if (key === todayInAppTimeZone()) return 'Hoy';
  if (key === dayInAppTimeZone(-1)) return 'Ayer';
  // Format via a UTC-anchored Date so the weekday/day/month can't shift by the device's own
  // timezone — `key` is a plain calendar day, not an instant.
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** Movimientos tab. */
export function HistoryScreen() {
  const [range, setRange] = useState<RangeKey>('all');
  const [type, setType] = useState<TypeKey>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<BalanceType | null>(null);
  // Last deleted movement; kept after the confirmation closes so it stays rendered while the sheet animates out.
  const [deleted, setDeleted] = useState<BalanceType | null>(null);
  const [deletedOpen, setDeletedOpen] = useState(false);
  const closeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const theme = useTheme();

  const mapType = (t: TypeKey): 'income' | 'expense' | undefined => {
    if (t === 'all') return undefined;
    return t === 'in' ? 'income' : 'expense';
  };

  const router = useRouter();
  const { periods, selected: period, select, refresh: refreshPeriods } = usePeriods();
  const counts = usePeriodCounts();
  const { balances: allBalances, loading, refresh, removeBalance } = useBalance(range, mapType(type));
  // Only the selected period's movements (all of them while no period is loaded).
  const balances = useMemo(
    () => (allBalances ?? []).filter((b) => !period || isInPeriod(b.created_at, period)),
    [allBalances, period],
  );
  const { edit } = useQuickAdd();

  /** Opens the edit form for a movement. Only rows already linked to a synced expense/income can be edited. */
  const handleEdit = (tx: BalanceType) => {
    if (tx.balanceable_id == null) {
      Alert.alert('No disponible', 'Este movimiento solo se puede editar con conexión y una vez sincronizado.');
      return;
    }
    edit(tx);
  };

  useEffect(() => {
    return () => {
      if (closeTimeout.current) clearTimeout(closeTimeout.current);
    };
  }, []);

  /** Shows the delete confirmation for a movement, closing it on its own after a moment. */
  const showDeleted = (tx: BalanceType) => {
    if (closeTimeout.current) clearTimeout(closeTimeout.current);
    setDeleted(tx);
    setDeletedOpen(true);
    closeTimeout.current = setTimeout(() => setDeletedOpen(false), SUCCESS_DELAY_MS);
  };

  /** Asks for confirmation, deletes the movement and reports the outcome. */
  const handleDelete = (tx: BalanceType) => {
    if (tx.id == null) {
      Alert.alert('No disponible', 'Este movimiento solo se puede eliminar con conexión y una vez sincronizado.');
      return;
    }
    askConfirm({
      title: '¿Eliminar este movimiento?',
      message: `“${tx.description}” por ${signedCash(balanceSignedAmount(tx))} se eliminará de tu historial y del saldo de ${tx.account_name}.`,
      confirmLabel: 'Eliminar movimiento',
      onConfirm: async () => {
        const removed = await removeBalance(tx);
        if (removed) showDeleted(tx);
        else Alert.alert('No se pudo eliminar', 'Revisa tu conexión e inténtalo de nuevo.');
      },
    });
  };

  // Re-pull whenever the tab regains focus (e.g. after saving a movement on the quick-add screen).
  useFocusEffect(useCallback(() => { refresh(); refreshPeriods(); }, [refresh, refreshPeriods]));

  const income = (balances ?? []).filter((t) => t.type === 'income').reduce((s, t) => s + Math.abs(t.amount), 0);
  const expense = (balances ?? []).filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0);

  const groups = useMemo(() => {
    const map = new Map<string, BalanceType[]>();
    (balances ?? []).forEach((t) => {
      const k = dayKey(t);
      map.set(k, [...(map.get(k) ?? []), t]);
    });
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [balances]);

  // console.debug('Groups: ', JSON.stringify(groups));

  const activeFilters = (type !== 'all' ? 1 : 0);

  return (
    <ScreenLayout eyebrow="Historial" title="Movimientos" refreshing={loading} onRefresh={() => { refresh(); refreshPeriods(); }}>
      <PeriodSelector periods={periods} value={period} onChange={select} counts={counts} onManage={() => router.push('/periods')} />

      <Card hero>
        <View className="flex-row items-start justify-between">
          <View>
            <Text className="text-[13px] font-strong text-white/80">Balance del periodo</Text>
            <Text className="mt-0.5 font-display text-[32px] text-white">{signedCash(income - expense)}</Text>
          </View>
          <Pill tone="muted">{(balances ?? []).length} mov.</Pill>
        </View>
        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 rounded-[14px] bg-white/20 px-3 py-2.5">
            <View className='flex flex-row gap-2 items-center'>
              <Icon name="up" size={15} color='white' />
              <Text className="text-[12px] font-strong text-white/90">Ingresos</Text>
            </View>
            <Text className="mt-0.5 font-display text-[17px] text-white">{cashFormat(income)}</Text>
          </View>
          <View className="flex-1 rounded-[14px] bg-black/20 px-3 py-2.5">
            <View className='flex flex-row gap-2 items-center'>
              <Icon name="down" size={15} color='white' />
              <Text className="text-[12px] font-strong text-white/90">Gastos</Text>
            </View>
            <Text className="mt-0.5 font-display text-[17px] text-white">{cashFormat(expense)}</Text>
          </View>
        </View>
      </Card>

      <View className="flex-row items-center justify-between">
        <View className="flex-row flex-wrap gap-2 flex-1">
          {RANGES.map((r) => (
            <Chip key={r.value} label={r.label} active={range === r.value} onPress={() => setRange(r.value)} />
          ))}
        </View>
        <IconButton icon="filter" solid={activeFilters > 0} onPress={() => setFilterOpen(true)} />
      </View>

      {/* History transactions */}
      {groups.length === 0 ? (
        <Card>
          <EmptyState icon="search" message="Sin movimientos en este periodo con estos filtros. Prueba con otro periodo." />
        </Card>
      ) : (
        groups.map(([key, items]) => {
          const net = items.reduce((s, t) => s + balanceSignedAmount(t), 0);
          return (
            <View key={key}>
              <View className="flex-row items-center justify-between px-1 pb-1.5 pt-3">
                <Text className="font-display text-[13px]">{dayLabel(key)}</Text>
                <Text className="font-display text-[12.5px] text-muted">{signedCash(net)}</Text>
              </View>
              <Card flush>
                {items.map((t, i) => (
                  <View key={`${key}-${i}`} style={i > 0 ? { borderTopWidth: 1, borderTopColor: 'transparent' } : undefined}>
                    <TransactionRow item={t} onPress={() => setSelected(t)} />
                  </View>
                ))}
              </Card>
            </View>
          );
        })
      )}

      <Sheet open={filterOpen} onClose={() => setFilterOpen(false)} title="Filtros">
        <View className="gap-[7px] pb-2">
          <Text className="text-[12.5px] font-strong text-muted">Tipo</Text>
          <View className="flex-row flex-wrap gap-2">
            {([['all', 'Todos'], ['in', 'Ingresos'], ['out', 'Gastos']] as [TypeKey, string][]).map(([k, l]) => (
              <Chip key={k} label={l} active={type === k} onPress={() => setType(k)} />
            ))}
          </View>
        </View>
      </Sheet>

      <Sheet open={deletedOpen} onClose={() => setDeletedOpen(false)}>
        {deleted && (
          <SuccessState
            iconColor={deleted.type === 'income' ? theme.income : theme.expense}
            iconBackgroundColor={deleted.type === 'income' ? theme.incomeSoft : theme.expenseSoft}
            title="Movimiento eliminado"
            subtitle={`${cashFormat(Math.abs(deleted.amount))} · ${deleted.description}`}
          />
        )}
      </Sheet>

      <ManageTxSheet tx={selected} onClose={() => setSelected(null)} onEdit={handleEdit} onDelete={handleDelete} />
    </ScreenLayout>
  );
}

export default HistoryScreen;
