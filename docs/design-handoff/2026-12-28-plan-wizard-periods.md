# Design handoff: plan wizard on budget periods (2026-12-28)

Scope / source: `design/` against the app on branch `auth-system`, covering the uncommitted working-tree changes and commit `96f5953`.

- Uncommitted: `design/src/{wizard,wizard-steps,periods,data}.jsx`, `design/OinkBudget Plan Wizard.html`. The other HTML diffs only change a runtime `data-key`. `design/_runtime/` is ignored.
- `96f5953`: `app.jsx`, `auth.jsx`, `auth.css`, `budgets.jsx`, `dashboard.jsx`, `data.jsx`, `transactions.jsx`.
- Styles read: `design/wizard.css`.
- Not re-audited line by line: accounts, categories, txcats, quickadd, picker, budget-row, icons (not touched by the changes above). Screenshots were not used.
- The earlier handoff `2026-12-28-periods-scope.md` is now implemented (drawer row, shared selected period, selector on Inicio and Movimientos, range chips, footnote).

## 1. Summary

| Item | Type | Status | Target file(s) |
|---|---|---|---|
| Wizard goes from 4 steps to 3 (accounts step removed) | screen | CHANGED | `screens/PlanWizardScreen.tsx`, `hooks/usePlanWizard.ts`; delete `PlanAccountsStep.tsx` |
| Step 1: pick or create a budget period (replaces Mensual/Quincenal/Semanal) | component | CHANGED | `components/features/PlanPeriodStep.tsx`, `utils/plan.ts`, `types/PlanType.ts` |
| Step 2: period caption | component | CHANGED | `components/features/PlanIncomeStep.tsx` |
| Step 2: "¿A qué cuenta llega este ingreso?" + register the income on finish | component / data | NEW (never ported) | `PlanIncomeStep.tsx`, `usePlanWizard.ts` |
| Plan budgets saved into the chosen period | data | CHANGED | `usePlanWizard.ts` |
| Congrats recap: period range, "Ingreso · {cuenta}" | component | CHANGED | `components/features/PlanCongrats.tsx` |
| Budget card actions stacked | component | CHANGED (older drift, breaks the button rule) | `components/features/BudgetAccordionCard.tsx` |
| Login "¿Olvidaste tu contraseña?" | component | NEW, blocked (no endpoint) | not in prompt |
| Budgets banner "Tienes $X sin asignar en este periodo." | component | NEW, blocked (no income figure) | not in prompt |
| Periods on Inicio/Movimientos/Presupuestos, PeriodSheet, PeriodsScreen, PeriodForm, drawer row | screens | IMPLEMENTED | - |
| Budgets period pill, "N presupuestos", empty copy; NewBudgetForm "Se agregará al periodo" | screen | IMPLEMENTED | - |
| Login logo tile (`.login-logo`) | component | IMPLEMENTED | - |
| Wizard step 3 "Reparte tu ingreso" | component | IMPLEMENTED (unchanged) | - |
| `PeriodForm` `onSaved(id)` | prop | IMPLEMENTED (`onSubmit` already resolves with the saved period) | - |
| localStorage persistence, wizard HTML script/CSS links, `data-key` | prototype | N/A | - |

## 2. Tokens & styles delta
None. All wizard styles use existing variables. The only new CSS in use is `.inc-acc*` (`wizard.css`), specified in 3.3. `cal`, `plus`, `bolt`, `check` icons already exist.

## 3. Item specs

### 3.1 Wizard shell (CHANGED)
Source: `wizard.jsx:11-15, 92-105, 152-199`.

| Step | Title | Subtitle |
|---|---|---|
| 1 | `¿Para qué periodo es tu plan?` | `Elige un periodo existente o crea uno nuevo.` |
| 2 | `¿Cuánto ingresa?` | `Captura el ingreso que vas a repartir.` |
| 3 | `Reparte tu ingreso` | `Asigna un monto o porcentaje a cada presupuesto recurrente.` |

- `PLAN_STEP = { period: 0, income: 1, split: 2, done: 3 }`. The header reads `Paso N de 3`.
- Continue gating: step 1 needs a period; step 2 needs `income > 0` and an income account; step 3 keeps the app's `allocated > 0`.
- CTA copy is unchanged (`Continuar`, `Crear mi plan`, `Crear plan · queda $X`).
- The accounts step, its "Nueva cuenta" sheet and `createAccount` go away. `NewAccountForm` itself stays (Cuentas uses it). `StepCuentas` is still defined in the design but is no longer rendered.

### 3.2 Step 1, period (CHANGED)
Source: `wizard-steps.jsx` `StepPeriodo`; `wizard.jsx:27-35, 201-204`.

- List: all periods, newest `start_date` first, as `OptionCard` (radio). Leading 46x46 r14 tile with icon `cal` size 23 (keep the current selected/unselected colors).
  - Title: period range, `formatPeriod(start_date, end_date)`.
  - Subtitle: `{periodStatus(p, periods).label} · {budgetCountLabel(n)}` (`Activo · 6 presupuestos`, `Cerrado · Sin presupuestos`).
- Below the list, a dashed row. Reuse the styling of the current "Crear cuenta nueva" row in `PlanAccountsStep.tsx` (copy it before deleting the file): 42x42 `bg-card-2` tile with `plus` 20, stroke 2.6; `rounded-inner`, `border-[1.5px] border-dashed border-border-2`, `px-3.5 py-[13px]`.
  - Title `Crear nuevo periodo`, subtitle `Define sus fechas de inicio y fin`.
- Footnote (icon `bolt`): `Cada presupuesto del plan pertenecerá al periodo que elijas.`
- Default selection: the active period, else the first in the list.
- The dashed row opens a `Sheet` titled `Nuevo periodo` with `PeriodForm` (no `period`, so no delete). On save: select the new period, close, and `notifySuccess({ title: 'Periodo creado', subtitle: formatPeriod(...) })`.
- The wizard's selection is local. It must not use or change the shared tab selection (`usePeriods().selected/select`).
- Props: `periods`, `selectedId: number | null`, `onSelect(id)`, `counts`, `onNewPeriod()`, `errorMessage?`.
- No periods / offline (not designed): show only the dashed row and footnote, plus `error.message` if the load failed. Continue stays disabled.

### 3.3 Step 2, income (CHANGED + NEW)
Source: `wizard-steps.jsx` `StepIngreso`; `wizard.jsx:53-70`; `wizard.css:186-196`.

- Keep the amount, hint `Disponible en tus cuentas: $X`, quick chips and keypad.
- Caption under the keypad: icon `cal` 15 + `Ingreso del periodo · {formatPeriod(...)}`.
- New field (about 18px above it):
  - Label `¿A qué cuenta llega este ingreso?` (same label style as `LoginForm`: `font-strong text-[12.5px] text-muted`).
  - Two-column grid, gap 8 (`flex-row flex-wrap justify-between gap-y-2`, item width `48.5%`).
  - Item: `min-h-[52px] flex-row items-center gap-2.5 rounded-inner border-[1.5px] border-border-2 bg-card px-2.5 py-2`, `active:scale-[0.98]`.
  - `IconTile` size 34 from `getAccountTypeStyle(a.type)`; colored only when selected (as in the current `PlanAccountsStep`).
  - Name `text-[13.5px] font-display`, `numberOfLines={1}`, flex 1.
  - 24px round check, only visible when selected: income background and border, white `check` 13, stroke 3. Keep its space when hidden.
  - Selected item: `border-income bg-income-soft`.
  - `accessibilityRole="radio"`, `accessibilityState={{ checked }}`.
  - Helper: `Al terminar se registrará como ingreso en esta cuenta.` (`text-[12px] font-strong text-muted px-0.5`).
- Accounts: the non-hidden ones (see Q1). `accountsTotal` is their sum. Default selection is the first; if the selected one disappears, fall back to the first.
- On finish, when `income > 0` and an account is selected, create one income:
  - `description: 'Ingreso del plan'`, `amount: income`, `account`, `account_id: account.id ?? 0` (same convention as `QuickAddScreen`), `created_at: new Date()`.
  - `category_id`: first category with `type === 'income'` that is not the default "Otro"; `null` if none (see Q3).
  - Use `useIncomes().createIncome`.

### 3.4 Saving the plan (CHANGED)
The design only swaps cadence for period; this is the required app mapping.

- Budgets come from `useBudgets(periodId)`. Match by name only among budgets with `b.period_id === periodId`, so an earlier period's budget is never moved or overwritten.
- Each saved budget: `period_id: periodId`, `start_date`/`end_date` = the period's dates, `is_recurrent: true`, `period: existing?.period ?? 'monthly'`.
- Do not submit while the period's budgets are still loading (the hook keeps the previous list until the fetch resolves), which would create duplicates.
- Order: budgets first, then the income. If either fails, stay on step 3 with the existing `submitError` text. A retry must not create a second income after one succeeded.
- No `notifySuccess` on finish: the congrats screen is the confirmation.

### 3.5 Congrats (CHANGED)
Source: `wizard.jsx:134-140`.

- `Periodo` cell: icon `cal` + period range (let it wrap in the half-width cell).
- Second cell label: `Ingreso · {account.name}` (`Ingreso` if no account).
- Everything else unchanged.

### 3.6 BudgetAccordionCard actions (CHANGED)
Source: `budgets.jsx`, the `.stack` under "Periodo:".

- The app puts `Editar` and a trash-only button side by side. Stack them with gap 4: `Editar` (`variant="soft" icon="edit" block`), then below it the quieter `Eliminar presupuesto` (icon `trash` 17, design `btn-text danger`: no background, expense-colored label). `Button` has no danger-text variant: add `danger-text` to `components/ui/Button.tsx` (transparent, `text-expense` label and icon, `active:bg-card-2`) and cover it in `Button.test.tsx`. The confirm copy is already correct.

### Tests
- Rewrite `hooks/usePlanWizard.test.ts`: 3-step navigation, active-period default, gating, matching limited to the period, `period_id` and dates, one income with account and category, no duplicate income on retry, hidden accounts excluded.
- New `PlanPeriodStep.test.tsx` and `PlanIncomeStep.test.tsx`; update `BudgetAccordionCard.test.tsx` for the delete button.

## 4. Data / backend needs
- No new endpoints for the wizard. It uses `/periods`, `/budgets?period_id=`, `/incomes`, `/recurrent-budgets`, `/categories`.
- Confirm `POST/PUT /budgets` accepts `period_id` (the app already sends it). `budgetService` notes that the API no longer returns `period` and `is_recurrent`.
- "¿Olvidaste tu contraseña?" would need a password-reset endpoint. None exists in the app.
- The unassigned banner needs the user's income as an amount. Budgets UI works only with `percentage_value`.

## 5. Open questions & deviations
1. Hidden accounts: the design lists every account (its mock data has none hidden). Default taken: exclude hidden.
2. With zero accounts, step 2 cannot be completed, and the design no longer lets the wizard create one. No empty state is designed.
3. The design uses the "first income category" (`Salario` in mock data). The app sorts categories by name, so which one is first may differ. Is there a preferred category?
4. Should finishing the wizard also switch the shared tab period to the plan's period? Not in the design. Default: no, so a plan for a non-active period will not be visible until the user picks it.
5. Running the wizard twice records two incomes. This matches the design.
6. Login, forgot password: design copy is `¿Olvidaste tu contraseña?`, email error `Escribe tu correo para enviarte el enlace`, success `Revisa tu correo` / email. Needs an endpoint first.
7. Login drift: `96f5953` removed the design's form-level error box, and the design has no "Mantener sesión iniciada" switch. The app has both. Keep the app as is and restore both in `design/`.
8. Unassigned banner: add an income figure to the app, or drop the banner from the design? Related older gaps in the same card: no allocated amount or per-row amounts.
9. `formatPeriod` shows both months (`1 jun – 30 jun 2026`); the design's `fmtRange` shows `1 – 30 jun 2026`. Kept the app's format, consistent with its other screens.
10. Congrats without an "Ahorro" row shows "Sin asignar" in the app and `0%` Ahorro in the design. Left as is.

## 6. Implementation prompt

You are porting the updated plan wizard into Oink Budget (Expo / React Native, TypeScript, NativeWind, Android/iOS only). Repo: `/home/uli/workspace/personal-projects/oinkbudget`. Read `CLAUDE.md`, `design/CLAUDE.md` and `docs/design-handoff/2026-12-28-plan-wizard-periods.md` (the detailed spec; follow its sections 3.1-3.6). Design source of truth: `design/src/wizard.jsx`, `design/src/wizard-steps.jsx`, `design/wizard.css`, `design/src/budgets.jsx`. The design changes are uncommitted in the working tree; do not revert them.

Project rules:
- Flat root layout, no `src/`; alias `@/*`.
- All UI strings in Spanish, copied verbatim from the design.
- TypeDoc comments on every function.
- Entity interfaces only in `types/`. Screens call hooks only, never axios/fetch (`api/` -> `services/` -> `hooks/` -> screens).
- Deletes go through `askConfirm()`, never `Alert.alert`. Successful CRUD calls `notifySuccess({ title, subtitle, tone })` (`tone: 'expense'` for deletes).
- Never call a `BottomSheetModal` ref `.dismiss()`.
- Never two buttons side by side (only Gasto/Ingreso on Home).
- Add `*.test.tsx` next to new or changed components; export new components from the barrel `index.ts`; update the `CLAUDE.md` component lists.
- If you must deviate from the design, update `design/` or flag it.

Steps, in order:
1. Tokens: none.
2. Types and utils: remove `PlanPeriodType` from `types/PlanType.ts`, and `PlanPeriodOption`, `PLAN_PERIODS`, `getPlanPeriod` from `utils/plan.ts`. Keep `periodRange` and `formatDateRange` (used elsewhere). Do not add new entity types.
3. UI primitives: add the `danger-text` variant to `Button` (3.6). Otherwise reuse `OptionCard`, `IconTile`, `Sheet`, `Keypad`, `Chip`, `StepProgress`, `Icon`; no new primitives.
4. Features:
   - `PlanPeriodStep.tsx`: rewrite per 3.2 (presentational, props only; use `periodStatus`, `budgetCountLabel`, `formatPeriod`).
   - `PlanIncomeStep.tsx`: per 3.3; new props for period (`PeriodType`), accounts, selected account and `onAccountChange`.
   - `PlanCongrats.tsx`: per 3.5.
   - `BudgetAccordionCard.tsx`: per 3.6.
   - Delete `PlanAccountsStep.tsx` and its barrel export.
5. Hook `hooks/usePlanWizard.ts`: new `PLAN_STEP`; use `usePeriods()` but keep a local `periodId` (default active); `useBudgets(periodId)`; `useAccounts()` limited to non-hidden accounts plus a local income account; `useCategories()` and `useIncomes()` for the income; save logic per 3.4. Remove account toggling and `selectAccount`.
6. Screen `screens/PlanWizardScreen.tsx`: three steps with the 3.1 copy; `usePeriodCounts()` for step 1; "Nuevo periodo" `Sheet` with `PeriodForm` (pass `periods`, `fieldErrors`, `errorMessage`, `loading`; clear field errors on open and close). Remove the account sheet. Hardware back must still walk the steps. `app/plan-wizard.tsx` already provides `BottomSheetModalProvider`.
7. Tests per the spec's "Tests" list.
8. Docs: in `CLAUDE.md`, replace `PlanAccountsStep` in the component list, and rewrite the plan wizard note (3 steps; split is step 3; budgets are matched by name within the chosen period; finishing also records the income).

Out of scope until the open questions are answered: forgot password, the unassigned banner, removing the login error box or "Mantener sesión iniciada", switching the shared period after finishing.

Acceptance:
- `npx tsc --noEmit` is clean and `npm test` is green.
- No references remain to `PlanAccountsStep`, `PLAN_PERIODS`, `getPlanPeriod` or `PlanPeriodType`.
- Manual: the wizard shows `Paso 1 de 3`; creating a period in step 1 selects it; finishing creates or updates budgets only in that period and records exactly one "Ingreso del plan" in the chosen account.
