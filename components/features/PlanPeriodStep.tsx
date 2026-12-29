 /**
  * PlanPeriodStep — step 1 of the plan wizard: which budget period the plan is for.
  * Ported from `StepPeriodo` in `design/src/wizard-steps.jsx`.
  */
 import { Pressable, View } from 'react-native';
 import { Icon, OptionCard, Text } from '@/components/ui';
 import type { PeriodType } from '@/types/PeriodType';
 import { formatPeriod } from '@/utils/formatting';
 import { budgetCountLabel, periodStatus } from '@/utils/periods';
 import { useTheme } from '@/styles/useTheme';

 export interface PlanPeriodStepProps {
   periods: PeriodType[];
   selectedId: number | null;
   onSelect: (id: number) => void;
   /** Budgets per period id. */
   counts: Record<number, number>;
   /** Opens the new-period form. */
   onNewPeriod: () => void;
   /** Why the periods could not be loaded. */
   errorMessage?: string | null;
 }

 /** Pick-one list of periods, newest first, plus a shortcut to create one. */
 export function PlanPeriodStep({
   periods, selectedId, onSelect, counts, onNewPeriod, errorMessage,
 }: PlanPeriodStepProps) {
   const t = useTheme();
   const sorted = [...periods].sort((a, b) => b.start_date.getTime() - a.start_date.getTime());
   return (
     <View className="gap-3" accessibilityRole="radiogroup">
       {sorted.map((p) => {
         const selected = selectedId === p.id;
         return (
           <OptionCard
             key={p.id}
             title={formatPeriod(p.start_date, p.end_date)}
             subtitle={`${periodStatus(p, periods).label} · ${budgetCountLabel(counts[p.id] ?? 0)}`}
             selected={selected}
             onPress={() => onSelect(p.id)}
             leading={
               <View
                 className="h-[46px] w-[46px] items-center justify-center rounded-[14px]"
                 style={{ backgroundColor: selected ? t.primary : t.primarySoft }}
               >
                 <Icon name="cal" size={23} strokeWidth={2.1} color={selected ? t.onPrimary : t.primary} />
               </View>
             }
           />
         );
       })}

       {periods.length === 0 && errorMessage ? (
         <Text className="text-center text-[13px] font-strong text-expense">{errorMessage}</Text>
       ) : null}

       <Pressable
         onPress={onNewPeriod}
         accessibilityRole="button"
         className="flex-row items-center gap-3.5 rounded-inner border-[1.5px] border-dashed border-border-2 px-3.5 py-[13px] active:scale-[0.985] active:bg-primary-soft"
       >
         <View className="h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-card-2">
           <Icon name="plus" size={20} strokeWidth={2.6} color={t.muted} />
         </View>
         <View className="min-w-0 flex-1">
           <Text className="font-display text-[15px]">Crear nuevo periodo</Text>
           <Text className="mt-0.5 text-[12.5px] font-semi text-muted">Define sus fechas de inicio y fin</Text>
         </View>
       </Pressable>

       <View className="flex-row items-center gap-2 px-1.5 pt-2">
         <Icon name="bolt" size={16} strokeWidth={2.2} color={t.muted} />
         <Text className="flex-1 text-[13px] font-strong text-muted">
           Cada presupuesto del plan pertenecerá al periodo que elijas.
         </Text>
       </View>
     </View>
   );
 }