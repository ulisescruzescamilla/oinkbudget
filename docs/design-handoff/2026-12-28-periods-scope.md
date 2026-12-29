# Design handoff: shared period scope + Periodos drawer row (2026-12-28)
Scope / source: whole `design/` compared with the app, prioritising recent period work (commits 470e3c7, 96f5953; uncommitted `PeriodsScreen`, `PeriodForm`, `DateField`, `usePeriods`, `periodService`). Files read: `design/src/{periods,app,dashboard,transactions,budgets,data}.jsx`, `design/periods.css`, plus the app counterparts (`PeriodSelector`, `PeriodForm`, `PeriodsScreen`, `BudgetsScreen`, `DashboardScreen`, `HistoryScreen`, `AppBar`, `SideMenu`, `usePeriods`, `useBudgets`, `useBalance`, `balanceService`). `design/` has no uncommitted changes. Everything outside periods (auth, wizard, accounts, categories, txcats, quickadd, picker, budget-row, icons) was not re-audited in depth and is assumed IMPLEMENTED per CLAUDE.md.

## 1. Summary
| Item | Type | Status | Target file(s) |
|---|---|---|---|
| Periodos screen (list + empty) | screen | IMPLEMENTED | `screens/PeriodsScreen.tsx` |
| PeriodForm (dates, active switch, overlap, delete confirm) | component | IMPLEMENTED (uncommitted) | `components/features/PeriodForm.tsx` |
| DateField `presets`/`minimumDate` | component | IMPLEMENTED (uncommitted) | `components/features/DateField.tsx` |
| PeriodSelector trigger + sheet on Presupuestos | component | CHANGED (copy only) | `components/features/PeriodSelector.tsx` |
| "Periodos" row in settings drawer | component | NEW | `navigation/AppBar.tsx` |
| PeriodSelector on Inicio, scoping budgets + latest movements | screen | NEW | `screens/DashboardScreen.tsx` |
| PeriodSelector on Movimientos, scoping list/balance, new range chips | screen | NEW / CHANGED | `screens/HistoryScreen.tsx` |
| One shared selected period across tabs | hook/state | NEW | `hooks/usePeriods.ts` (+ small provider) |
| NewBudgetForm "Se agregará al periodo …", Budgets unassigned/empty copy | component | IMPLEMENTED | - |
| Compact PeriodSelector variant (`.period-chip.compact`) | component | N/A (defined in CSS, never used by any screen) | - |
| Design canvas / tweaks / icon kit / offline bundles | prototype | N/A | - |

## 2. Tokens & styles delta
None. `design/periods.css` uses only existing variables (`--primary-soft`, `--card`, `--card-2`, `--border-2`, `--r-inner`, `--sh-soft`, `--faint`). No new icons: `cal`, `bolt`, `settings`, `chevd`, `chev`, `check`, `trash` exist in the app.

## 3. Item specs (NEW and CHANGED only)

### 3.1 "Periodos" drawer row (NEW)
- Source: `design/src/app.jsx:50` (order: Presupuestos recurrentes, **Periodos**, Categorías, Modo oscuro, Cerrar sesión).
- Copy: label `Periodos`, sub `Crea, edita y elimina los periodos de tus presupuestos`, icon `cal`.
- RN: add item `{ id: 'periods', icon: 'cal', label, sub, onPress: () => { setMenu(false); router.push('/periods'); } }` between recurrent-budgets and categories in `navigation/AppBar.tsx`. Route `/periods` already exists. Update the CLAUDE.md Routing sentence ("the design's drawer row for it is not implemented") accordingly.
- Tests: if an AppBar/SideMenu test exists, add an assertion; otherwise none.

### 3.2 Shared selected period + PeriodSelector on Inicio and Movimientos (NEW)
- Source: `app.jsx:26-28,119-125,156` (single `period` state in App, one `PeriodSheet`), `dashboard.jsx:3,7,13,63,98`, `transactions.jsx:4,17-19,38,44,93`.
- Behaviour: one selected period (default = active period) scopes Inicio, Movimientos and Presupuestos. Sheet footnote changes it everywhere. Today `usePeriods` keeps `picked` per hook instance, so each tab would diverge. Make the selection shared (e.g. a `PeriodProvider`/context mounted in `app/_layout.tsx`, or module-level store consumed by `usePeriods`) without breaking `PeriodsScreen`, which uses the same hook.
- Inicio (`DashboardScreen`): render `<PeriodSelector>` as the first element (full variant, same as Presupuestos, above "Gastos de hoy"). "Disponible por presupuesto" uses `useBudgets(selected?.id ?? null)` (already supported). Empty copy `Aún no hay presupuestos en este periodo.` inside that card when no budgets (text `text-[13px] font-strong text-muted`, padding 6/2). "Últimos movimientos": only balances whose date is within `start_date..end_date` of the selected period, first 4; empty copy `Sin movimientos en este periodo.` (padding `10px 18px 16px`). "Gastos de hoy" ring/trend stay untouched.
- Movimientos (`HistoryScreen`): `<PeriodSelector>` first, above the hero card. Filter `balances` to the selected period's date range (compare with `dayKey`, Mexico City day). "Balance del periodo" and the `{n} mov.` pill then reflect the filtered set. Range chips in the design: `Todo el periodo` (default `all`), `Hoy`, `7 días` (replaces app's `Hoy/Semana/Mes/Todo`, default today). Empty copy: `Sin movimientos en este periodo con estos filtros. Prueba con otro periodo.` Keep the type filter sheet as is.
- Pass `counts` and `onManage={() => router.push('/periods')}` to PeriodSelector exactly as `BudgetsScreen` does (`budgetService.countByPeriod()`); extract that counts logic into `usePeriods`/a helper to avoid triplicating it.
- Offline: periods have no cache, so with no periods the selector shows `Sin periodos` and screens must stay unfiltered (existing behaviour).

### 3.3 PeriodSelector sheet footnote (CHANGED)
- Source: `periods.jsx` PeriodSheet. Design: `Cada presupuesto pertenece a un periodo. Cambiarlo actualiza Inicio, Movimientos y Presupuestos.` App: `Cada presupuesto pertenece a un periodo.` Update the string in `components/features/PeriodSelector.tsx` (and its test if it asserts the text). Only valid once 3.2 is done.

## 4. Data / backend needs
- No new endpoints. Period filtering of movements is client-side on `created_at` (design filters `TX` by date). If `/balances` can't be filtered locally for old periods because the API only returns the current set, open question below.
- Need a way to share the selected period id between tabs (client state only).

## 5. Open questions & deviations
1. Does `GET /balances` return all history (so older periods can be shown), or only a window? Client-side period filtering depends on it. Do not invent a `period_id`/`from`/`to` query param without backend confirmation.
2. Movimientos range chips: adopt `Todo el periodo / Hoy / 7 días` (design) or keep `Hoy/Semana/Mes/Todo`? Design is source of truth, so default is adopt; `range` is sent to `/balances` today, so `Todo el periodo` = `all` + client period filter, `7 días` = `week`.
3. Header titles: design `SCREENS.home` is eyebrow `Buenas tardes` / title `Tu resumen`, `budgets` eyebrow `Plan mensual`; app uses `Tu resumen`/`Inicio`. Not touched by this change; flag only.
4. Delete confirm for a period says budgets are also deleted; the app mirrors it. Confirm the API cascades.
5. Deviation to record: design `PeriodForm` uses native date inputs; app uses `DateField` with `presets={false}` (intentional).

## 6. Implementation prompt
You are implementing a design-to-app port for Oink Budget (Expo / React Native, TypeScript, NativeWind). Source of truth: `design/src/periods.jsx`, `design/src/app.jsx`, `design/src/dashboard.jsx`, `design/src/transactions.jsx`, `design/periods.css`. Read `/home/uli/workspace/personal-projects/oinkbudget/CLAUDE.md` and `design/CLAUDE.md` first. Detailed spec: `docs/design-handoff/2026-12-28-periods-scope.md`.

Project rules: flat root layout, no `src/`, alias `@/*`; all UI strings in Spanish copied verbatim from the design; TypeDoc comments on every function; entity interfaces only in `types/`; screens call hooks only (never axios/fetch); layers `api/` -> `services/` -> `hooks/` -> screens; deletes through `askConfirm()`, never `Alert.alert`; successful CRUD calls `notifySuccess({ title, subtitle, tone })` (`tone: 'expense'` for deletes); never call `BottomSheetModal` ref `.dismiss()`; never two buttons side by side (only Gasto/Ingreso on Home); reuse existing primitives (`Button`, `Card`, `Sheet`, `Pill`, `Chip`, `EmptyState`); add/adjust `*.test.tsx` next to changed components; export new components from the barrel `index.ts`; update CLAUDE.md lists. Mobile only. If you must deviate from the design, update `design/` or flag it.

Do, in order:
1. Tokens: none needed.
2. Shared state: make the selected period shared between tabs. Preferred: a `PeriodProvider` context (new `hooks/usePeriodSelection.tsx` or inside `hooks/usePeriods.ts`) mounted in `app/_layout.tsx`; `usePeriods()` keeps its current API (`periods, selected, select, refresh, create/update/remove`) but reads/writes the shared selected id (default = active period; fall back to active if the picked id disappears after delete). Also expose or add a hook helper for per-period budget `counts` (currently built in `BudgetsScreen` and `PeriodsScreen` via `budgetService.countByPeriod()`); reuse it in all three screens.
3. UI/features: in `components/features/PeriodSelector.tsx` change the sheet footnote to `Cada presupuesto pertenece a un periodo. Cambiarlo actualiza Inicio, Movimientos y Presupuestos.` and update `PeriodSelector.test.tsx`.
4. Navigation: in `navigation/AppBar.tsx` add the drawer item between "Presupuestos recurrentes" and "Categorías": id `periods`, icon `cal`, label `Periodos`, sub `Crea, edita y elimina los periodos de tus presupuestos`, onPress closes the menu and `router.push('/periods')`.
5. Screens: 
   - `DashboardScreen`: first child `<PeriodSelector periods value onChange counts onManage={() => router.push('/periods')} />`; `useBudgets(selected?.id ?? null)`; empty text `Aún no hay presupuestos en este periodo.` in "Disponible por presupuesto"; "Últimos movimientos" limited to balances inside the selected period (first 4) with empty text `Sin movimientos en este periodo.`.
   - `HistoryScreen`: `<PeriodSelector>` above the hero card; filter movements to the selected period (use the Mexico City day key helper `dayKey`); range chips `Todo el periodo` (default, maps to `all`), `Hoy`, `7 días` (maps to `week`); empty message `Sin movimientos en este periodo con estos filtros. Prueba con otro periodo.`. No selected period (offline) = no date filter.
   - `BudgetsScreen`: switch to the shared selection; no visual change.
6. Tests: update/add tests for `PeriodSelector`, `BudgetsScreen`, and add a `DashboardScreen`/`HistoryScreen` test or extend existing ones for period scoping and the new empty copy; add a hook test for the shared selection if a pattern exists.
7. Docs: update CLAUDE.md (Routing: periods drawer row now implemented; State Management: shared selected period; component list if anything is added). Do not edit `design/` unless you deviate.

Do not resolve open questions 1 and 2 by inventing backend params; apply the client-side filter and note any limitation.

Acceptance: `npx tsc --noEmit` clean; `npm test` green; manually: drawer shows Periodos, picking a period on any tab changes Inicio, Movimientos and Presupuestos together.
