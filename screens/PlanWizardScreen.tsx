/**
 * PlanWizardScreen — "Armar mi plan": three guided steps (period,
 * income, split) that end by saving the split as budgets.
 * Ported from `design/src/wizard.jsx`, wired through `usePlanWizard`.
 */
import { useCallback, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Heading, IconButton, Sheet, StepProgress, Text } from '@/components/ui';
import {
  notifySuccess,
  PeriodForm,
  PlanCongrats,
  PlanIncomeStep,
  PlanPeriodStep,
  PlanSplitStep,
} from '@/components/features';
import { usePeriodCounts } from '@/hooks/usePeriodCounts';
import { PLAN_STEP, usePlanWizard } from '@/hooks/usePlanWizard';
import type { PeriodPayload } from '@/services/periodService';
import { cashFormatRounded, formatPeriod } from '@/utils/formatting';
import { sameName } from '@/utils/plan';

/** Heading of each working step, in order. */
const STEPS = [
  { title: '¿Para qué periodo es tu plan?', sub: 'Elige un periodo existente o crea uno nuevo.' },
  { title: '¿Cuánto ingresa?', sub: 'Captura el ingreso que vas a repartir.' },
  { title: 'Reparte tu ingreso', sub: 'Asigna un monto o porcentaje a cada presupuesto recurrente.' },
];

/** Plan wizard screen. */
export function PlanWizardScreen() {
  const router = useRouter();
  const wizard = usePlanWizard();
  const { step, period, periodsApi } = wizard;
  const counts = usePeriodCounts();
  const [periodFormOpen, setPeriodFormOpen] = useState(false);
  // Bumped on every open so the form remounts with fresh values.
  const [periodFormKey, setPeriodFormKey] = useState(0);

  const isDone = step === PLAN_STEP.done;
  const { back } = wizard;

  // Hardware back walks the steps back before it leaves the wizard.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (step === PLAN_STEP.period || step === PLAN_STEP.done) return false;
        back();
        return true;
      });
      return () => sub.remove();
      // `back` only wraps a state setter, so `step` is the one real dependency.
    }, [step])
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const openPeriodForm = () => {
    periodsApi.clearFieldErrors();
    setPeriodFormKey((k) => k + 1);
    setPeriodFormOpen(true);
  };
  const closePeriodForm = () => { setPeriodFormOpen(false); periodsApi.clearFieldErrors(); };

  /** Creates the period, picks it for the plan and confirms it. */
  const createPeriod = async (payload: PeriodPayload) => {
    const created = await periodsApi.createPeriod(payload);
    if (created) {
      wizard.setPeriodId(created.id);
      notifySuccess({ title: 'Periodo creado', subtitle: formatPeriod(created.start_date, created.end_date) });
    }
    return created;
  };

  if (isDone && period) {
    const savingsBudget = wizard.recurrentBudgets.find((r) => sameName(r.name, 'Ahorro'));
    const savingsRow = wizard.rows.find((r) => r.recurrent_budget_id === savingsBudget?.id);
    return (
      <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-surface">
        <PlanCongrats
          period={period}
          income={wizard.income}
          allocated={wizard.allocated}
          budgetCount={wizard.rows.filter((r) => r.amount > 0).length}
          savings={savingsRow?.amount}
        />
        <View className="px-[18px] pb-4 pt-2.5">
          <Button icon="home" block size="lg" onPress={() => router.dismissTo('/')}>
            Ver mi resumen
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  const meta = STEPS[step];
  const isSplit = step === PLAN_STEP.split;
  const ctaLabel = !isSplit
    ? 'Continuar'
    : wizard.remaining > 0
      ? `Crear plan · queda ${cashFormatRounded(wizard.remaining)}`
      : 'Crear mi plan';

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-surface">
      <View className="gap-3 px-[18px] pb-3.5 pt-1">
        <View className="flex-row items-center justify-between">
          {step > PLAN_STEP.period ? (
            <IconButton icon="back" onPress={back} accessibilityLabel="Paso anterior" />
          ) : (
            <View className="h-10 w-10" />
          )}
          <Text className="text-[12.5px] font-display uppercase text-muted">
            Paso {step + 1} de {STEPS.length}
          </Text>
          <IconButton icon="close" iconSize={19} onPress={close} accessibilityLabel="Cerrar" />
        </View>
        <StepProgress steps={STEPS.length} current={step} />
        <View className="pt-0.5">
          <Heading className="text-[25px] leading-[28px]">{meta.title}</Heading>
          <Text className="mt-[5px] text-sm font-semi text-muted">{meta.sub}</Text>
        </View>
      </View>

      <ScrollView
        key={step}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {step === PLAN_STEP.period && (
          <PlanPeriodStep
            periods={periodsApi.periods}
            selectedId={period?.id ?? null}
            onSelect={wizard.setPeriodId}
            counts={counts}
            onNewPeriod={openPeriodForm}
            errorMessage={periodFormOpen ? null : periodsApi.error?.message}
          />
        )}
        {step === PLAN_STEP.income && period && (
          <PlanIncomeStep
            income={wizard.income}
            onChange={wizard.setIncome}
            period={period}
            accountsTotal={wizard.accountsTotal}
            accounts={wizard.accounts}
            selectedAccount={wizard.incomeAccount}
            onAccountChange={wizard.setIncomeAccount}
          />
        )}
        {isSplit && (
          <PlanSplitStep
            income={wizard.income}
            rows={wizard.rows}
            recurrentBudgets={wizard.recurrentBudgets}
            mode={wizard.mode}
            onModeChange={wizard.setMode}
            onRowChange={wizard.setRowAmount}
            onRemoveRow={wizard.removeRow}
            onAddRow={wizard.addRow}
            onSuggest={wizard.applySuggestion}
            onClear={wizard.clearAmounts}
            loadingRecurrentBudgets={wizard.recurrentBudgetsLoading}
            recurrentBudgetsError={wizard.recurrentBudgetsError?.message}
            onRetryRecurrentBudgets={wizard.reloadRecurrentBudgets}
          />
        )}
      </ScrollView>

      <View className="gap-2 bg-surface px-[18px] pb-4 pt-2.5">
        {wizard.submitError ? (
          <Text className="text-center text-[12px] font-semi text-danger">{wizard.submitError}</Text>
        ) : null}
        <Button
          block
          size="lg"
          iconRight={isSplit ? 'check' : 'arrowright'}
          loading={wizard.saving}
          disabled={!wizard.canContinue}
          onPress={wizard.next}
        >
          {ctaLabel}
        </Button>
      </View>

      <Sheet open={periodFormOpen} onClose={closePeriodForm} title="Nuevo periodo">
        <PeriodForm
          key={periodFormKey}
          periods={periodsApi.periods}
          onSubmit={createPeriod}
          onDone={closePeriodForm}
          fieldErrors={periodsApi.fieldErrors}
          errorMessage={periodsApi.error?.message}
          loading={periodsApi.loading}
        />
      </Sheet>
    </SafeAreaView>
  );
}

export default PlanWizardScreen;
