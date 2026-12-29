 /**
  * PlanIncomeStep — step 2 of the plan wizard: the income to split and
  * the account it lands in.
  * Ported from `StepIngreso` in `design/src/wizard-steps.jsx`.
  */
 import { Pressable, View } from 'react-native';
 import { Chip, Icon, IconTile, Keypad, KEYPAD_DELETE, Text } from '@/components/ui';
 import type { AccountType } from '@/types/AccountType';
 import type { PeriodType } from '@/types/PeriodType';
 import { cashFormatRounded, formatPeriod } from '@/utils/formatting';
 import { MAX_PLAN_INCOME } from '@/utils/plan';
 import { getAccountTypeStyle } from '@/styles/accounts';
 import { useTheme } from '@/styles/useTheme';

 const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', KEYPAD_DELETE];
 /** Amounts the shortcut chips add to the income. */
 const QUICK_AMOUNTS = [1000, 5000, 10000];

 export interface PlanIncomeStepProps {
   /** Income in whole pesos. */
   income: number;
   onChange: (income: number) => void;
   /** Period the plan is for. */
   period: PeriodType;
   /** Combined balance of the visible accounts, shown as a reference. */
   accountsTotal: number;
   /** Accounts that can receive the income. */
   accounts: AccountType[];
   /** Account the income lands in; one of `accounts`. */
   selectedAccount: AccountType | null;
   onAccountChange: (account: AccountType) => void;
 }

 const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', KEYPAD_DELETE];
 /** Amounts the shortcut chips add to the income. */
 const QUICK_AMOUNTS = [1000, 5000, 10000];

 /** Whole-peso amount capture with a keypad, add-amount shortcuts and the receiving account. */
 export function PlanIncomeStep({
   income, onChange, period, accountsTotal, accounts, selectedAccount, onAccountChange,
 }: PlanIncomeStepProps) {
   const t = useTheme();

   const set = (value: number) => onChange(Math.min(MAX_PLAN_INCOME, value));
   const press = (k: string) => {
     if (k === KEYPAD_DELETE) set(Math.floor(income / 10));
     else if (k === '000') set(income * 1000);
     else set(income * 10 + Number(k));
   };

   return (
     <View className="gap-3 pt-1">
       <Text className="text-center font-display text-[52px]" style={{ color: t.income }}>
         <Text className="text-[30px] text-muted">$ </Text>
         {income.toLocaleString('es-MX')}
       </Text>

       <View className="flex-row items-center justify-center gap-1.5">
         <Icon name="bank" size={15} strokeWidth={2.1} color={t.muted} />
         <Text className="text-[12.5px] font-strong text-muted">
           Disponible en tus cuentas: <Text className="font-strong text-text">{cashFormatRounded(accountsTotal)}</Text>
         </Text>
       </View>

       <View className="flex-row flex-wrap justify-center gap-2 pb-1">
         {QUICK_AMOUNTS.map((q) => (
           <Chip key={q} label={`+${cashFormatRounded(q)}`} onPress={() => set(income + q)} />
         ))}
         <Chip label="Limpiar" onPress={() => set(0)} />
       </View>

       <Keypad keys={KEYS} onPress={press} />

       <View className="flex-row items-center justify-center gap-2 pt-1">
         <Icon name="cal" size={15} strokeWidth={2.1} color={t.muted} />
         <Text className="text-[13px] font-strong text-muted">
           Ingreso del periodo · {formatPeriod(period.start_date, period.end_date)}
         </Text>
       </View>

       {accounts.length > 0 ? (
         <View className="mt-1.5 gap-2">
           <Text className="font-strong text-[12.5px] text-muted">¿A qué cuenta llega este ingreso?</Text>
           <View className="flex-row flex-wrap justify-between gap-y-2" accessibilityRole="radiogroup">
             {accounts.map((a) => {
               const style = getAccountTypeStyle(a.type);
               const selected = a === selectedAccount;
               return (
                 <Pressable
                   key={a.id ?? a.client_id}
                   onPress={() => onAccountChange(a)}
                   accessibilityRole="radio"
                   accessibilityState={{ checked: selected }}
                   className={`min-h-[52px] flex-row items-center gap-2.5 rounded-inner border-[1.5px] px-2.5 py-2 active:scale-[0.98] ${selected ? 'border-income bg-income-soft' : 'border-border-2 bg-card'}`}
                   style={{ width: '48.5%' }}
                 >
                   <IconTile
                     icon={style.icon}
                     size={34}
                     bg={selected ? style.color : undefined}
                     color={selected ? '#FFFFFF' : undefined}
                   />
                   <Text className="min-w-0 flex-1 font-display text-[13.5px]" numberOfLines={1}>{a.name}</Text>
                   {/* Space is kept when unselected so names don't shift. */}
                   <View className={`h-6 w-6 items-center justify-center rounded-full ${selected ? 'bg-income' : 'opacity-0'}`}>
                     <Icon name="check" size={13} strokeWidth={3} color="#FFFFFF" />
                   </View>
                 </Pressable>
               );
             })}
           </View>
           <Text className="px-0.5 text-[12px] font-strong text-muted">
             Al terminar se registrará como ingreso en esta cuenta.
           </Text>
         </View>
       ) : null}
     </View>
   );
 }