1# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Oink Budget** is a cross-platform personal finance app built with React Native (Expo). It's a Spanish-language budgeting app that tracks accounts, budgets, and transactions. Data is stored locally via SQLite and synchronized with a REST API.

## Commands

```bash
npm install          # Install dependencies (uses legacy-peer-deps)
npm start            # Start Expo dev server
npm run android      # Run on Android emulator
npm run ios          # Run on iOS simulator
npm run build        # Build for web (expo export)
npm test             # Run Jest tests
```

To run a single test file:
```bash
npx jest path/to/test.file.ts
```

## Architecture

### Routing
File-based routing via **Expo Router**. All screens live under `app/`. The main UI is a 4-tab layout (`app/(tabs)/`): Dashboard, History, Accounts, Budgets. A fifth route, `app/(tabs)/add.tsx` (quick-add), has no tab button: the tab bar's center FAB opens it and, while it is showing, closes it. The navigator uses `backBehavior="history"` so leaving it returns to the originating tab. The plan wizard (`app/plan-wizard.tsx`) lives in the root stack, outside the tabs, so it shows without the tab bar; it is pushed from the Budgets screen and wraps itself in its own `BottomSheetModalProvider`. The categories screen (`app/categories.tsx`) follows the same pattern: a root-stack route pushed from the "Categorías" row of the settings drawer, with a back button instead of the tab bar. The recurrent budgets screen (`app/recurrent-budgets.tsx`, "Presupuestos recurrentes") works the same way, pushed from its own drawer row. The periods screen (`app/periods.tsx`, "Periodos") is the same pattern, pushed from its own "Periodos" drawer row and from the "Administrar periodos" button of the period sheet (`PeriodSelector`'s `onManage`).

### Authentication
`hooks/useAuth.tsx` (`AuthProvider` in `app/_layout.tsx`) holds the session: a token in SecureStore means signed in, with no server call, so the app opens offline. `Stack.Protected` guards every route except `app/login.tsx`, and `screens/SplashScreen.tsx` covers the navigator at startup. The splash has two layers with the same background (gradient and circles): the native launch screen from `react-native-splash-screen` (`android/app/src/main/res/layout/launch_screen.xml`, `ios/OinkBudget/SplashScreen.storyboard`; edited by hand, no prebuild plugin), which `SplashScreen.tsx` hides on first layout, and the animated JS screen on top. Change both together with `design/auth.css`. `POST /login` returns `{ access_token, token_type, expires_in }`. On a 401 the response interceptor in `api/client.ts` calls `POST /refresh` once (shared by concurrent requests) and replays the request; only a rejected refresh ends the session (`utils/session.ts`), never a network or server failure. Logout is local and keeps cached data and queued writes; signing in with a different email wipes them (`clearLocalData`).

### API Layer
HTTP communication via **Axios**. Follows a strict 4-layer separation — screens never call axios directly.

```
api/client.ts          ← Axios instance + request/response interceptors
services/<entity>.ts   ← One file per backend resource (CRUD + custom actions)
hooks/use<Entity>.ts   ← Consumes a service, owns loading/error/data state
utils/tokenStorage.ts  ← expo-secure-store read/write/clear
utils/errorHandler.ts  ← Normalizes any thrown value into AppError
```

**Core rules:**
- `api/` handles HTTP config only — no business logic.
- `services/` map 1:1 to backend resources: `authService`, `accountService`, `budgetService`, `expenseService`, `categoryService`, `recurrentBudgetService` (`/recurrent-budgets`), `periodService` (`/periods`, no local cache; create/update/remove and reads need connectivity), `wizardService` (`POST /wizard-budget`, online only).
- `hooks/` expose state + mutation functions to UI: `useAuth`, `useAccounts`, `useBudgets`, `useExpenses`, `useCategories`, `useRecurrentBudgets`, `usePeriods`.
- Category mutations (`POST/PUT/DELETE /categories`) require connectivity — there is no offline queue for them; the local `categories` table is a read-through cache updated after each successful call. Each category has a `type` (`expense | income`, fixed after creation) that is sent on create/update; `CategoriesScreen` splits the list with Gastos/Ingresos tabs (`design/src/txcats.jsx`). Expenses and incomes carry an optional `category_id` matching their type; a budget is required on expenses and doesn't apply to incomes. Recurrent budgets (`/recurrent-budgets`) have no local cache at all: every call, reads included, requires connectivity.
- Screens call hooks only — never `fetch`/`axios` directly.
- Auth token is stored in the native keychain via `expo-secure-store` and attached automatically by the request interceptor (every call except `/login`).

**422 error handling:**
The API returns validation errors in this shape:
```json
{ "message": "...", "errors": { "field": ["message"] } }
```
`normalizeError` extracts `errors` into `AppError.fieldErrors: FieldErrors`. Hooks surface `fieldErrors` in state; form components receive it as a prop and render the first message per field via `getFieldError(fieldErrors, 'fieldName')`. Closing a form calls `clearFieldErrors()` to reset stale errors.

**Environment:**
Set `EXPO_PUBLIC_API_URL` in `.env` to point to the backend. Defaults to `http://localhost/api`.

### Local Data Layer
Raw SQL queries via `expo-sqlite` — no ORM. The `database/` directory contains repository files per entity (used by screens not yet migrated to the API layer):
- `database/index.ts` — DB initialization (called once in `app/_layout.tsx`)
- `database/accountRepository.ts`, `budgetRepository.ts`, `expenseRepository.ts`, `balanceRepository.ts`

**Schema:**
- `budgets` — name, max_limit, expense_amount, percentage_value, color, start_date, end_date
- `accounts` — name, amount, type (`cash | debit_card | credit_card`), hidden
- `expenses` — amount, description, account_id, budget_id, category_id, created_at
- `incomes` — amount, description, account_id, category_id, created_at
- `balances` — denormalized transaction log (amount, type `expense | income`, current_balance, budget_name, account_name, created_at)

### State Management
No global state library. Each screen fetches its own data via `useFocusEffect` (to refresh on navigation) or the hook's `refresh()` function. Pull-to-refresh is implemented with `RefreshControl` bound to `loading` + `refresh`. Mutations flow through hooks, which update local state optimistically after API success.

### UI Stack
- **NativeWind** — Tailwind CSS for React Native styling (no component library; GluestackUI was removed).
- Custom "Aurora" design system ported from the `design/` prototype.
- Icons are a custom line set rendered with `react-native-svg` (no `react-native-iconify`).

### Design-First Workflow
The `design/` folder (HTML/JSX prototype: `design/OinkBudget.html`, `design/OinkBudget Plan Wizard.html`, sources in `design/src/`, styles in `design/styles.css` / `design/wizard.css`) is the source of truth for all UI. **Every new frontend feature or visual change must exist in `design/` before it is implemented in the app.**

1. **Check the design first.** Before touching `components/`, `screens/` or `navigation/`, find the matching screen/component in `design/src/` and port layout, copy (Spanish strings), spacing, colors and states from it.
2. **No design, no implementation.** If the feature or change is not in `design/`, stop and add it to the prototype first (or ask the user to), get it validated there, then port it. Do not invent UI directly in React Native.
3. **Keep them in sync.** If an implementation detail forces a deviation from the design, update `design/` to match (or flag it to the user) so the prototype never drifts from the app.
4. **Follow `design/CLAUDE.md`.** Its UI rules (e.g. never two buttons side by side except Gasto/Ingreso on Home; deletes go through a confirm modal) apply to the app too.

Component organization (all at the repo root — there is no `src/`):
- `components/ui/` — dumb primitives: `Icon`/`OinkMark`, `Brandmark`, `Button`, `Card`/`CardHeader`, `IconButton`, `IconTile`, `Pill`, `ProgressBar`, `Ring`, `TrendBars`, `HeroBackground`, `Chip`, `Segmented`, `Sheet`, `Field`/`Input`, `Text`/`Heading`, `Keypad`, `StackedBar`, `Slider`, `StepProgress`, `OptionCard`, `HappyOink`, `ConfirmDialog` (`askConfirm()` + `ConfirmHost`, mounted once in `app/_layout.tsx`; every delete goes through it, never `Alert.alert`). Barrel: `components/ui/index.ts`.
- `components/features/` — business components: `TransactionRow`, `AccountCard`, `BudgetAccordionCard`, `BudgetRow` (budget share row with optional slider, shared by the wizard split step and `NewBudgetForm`), `AllocationBar`, `QuickAddForm`, `NewBudgetForm`, `NewAccountForm`, `PeriodSelector` (budgets period filter), `PillPicker` (2 most recent options + searchable sheet; recents in `utils/recentPicks.ts`, used by `QuickAddForm`), `PeriodForm` (create/edit/delete a period; used by `PeriodsScreen`), `CategoryForm` (expense/income type picker when given a `kind`; also used for recurrent budgets via its `copy` prop), `TypeTabs` (Gasto/Ingreso pill tabs shared by `QuickAddForm` and `CategoriesScreen`), `ManageTxSheet`, `EmptyState`, `SuccessState`, `SuccessHost` (`notifySuccess()`), `LoginForm`, and the plan wizard steps `PlanPeriodStep`, `PlanIncomeStep`, `PlanSplitStep`, `PlanCongrats`.
- `screens/` — one component per route (`DashboardScreen`, `HistoryScreen`, `AccountsScreen`, `BudgetsScreen`, `QuickAddScreen`, `PlanWizardScreen`, `CategoriesScreen`, `RecurrentBudgetsScreen`, `PeriodsScreen`, `LoginScreen`, plus `SplashScreen`); the `app/(tabs)/*.tsx` route files are thin wrappers that render them.
- `navigation/` — `AppBar` (settings button opens `SideMenu`, the right-side settings drawer with the dark-mode toggle), `SideMenu`, `CustomTabBar` (bottom nav + center FAB), `ScreenLayout`, `QuickAddProvider` (`open(mode)`/`close()` navigation for the quick-add screen), and React Navigation `theme`.

### Styling
Tailwind via NativeWind. Theme defined in `tailwind.config.js` with semantic Aurora tokens (`primary`, `income`, `expense`, `surface`, `card`, `text`, `muted`, `border`, …) backed by CSS variables in `global.css` for light/dark. Raw token values + radii/shadows live in `styles/theme.ts`; the category form's color swatches, icon set and default-category ("Otro") helpers in `styles/categories.ts`; account-type visuals in `styles/accounts.ts`. Use `useTheme()`/`useIsDark()` from `styles/useTheme.ts` for raw colors (SVG, gradients). The display font is Plus Jakarta Sans (`font-display`/`font-bold`/`font-semibold`/`font-sans`). Dark mode toggles via NativeWind `useColorScheme()` (from the "Modo oscuro" row in the AppBar settings drawer).

### Types
All shared entity interfaces live in `types/` and are the single source of truth across the entire app:
- `types/AccountType.ts` — `AccountType`, `KindOfAccountType`
- `types/BudgetType.ts` — `BudgetType`
- `types/ExpenseType.ts` — `ExpenseType`
- `types/IncomeType.ts` — `IncomeType`
- `types/BalanceType.ts` — `BalanceType`
- `types/RecurrentBudgetType.ts` — `RecurrentBudgetType`
- `types/PeriodType.ts` — `PeriodType` (budgets link to one through `period_id`)
- `types/PlanType.ts` — `PlanPeriodType`, `PlanSplitMode`, `PlanRowType` (plan wizard draft; not an API resource)

**Rule:** never define duplicate entity interfaces in `services/`, `hooks/`, or components. Services map API responses to these types; hooks work with them directly. If a new entity is needed, add it to `types/` first.

### Path Aliases
`@/*` maps to the project root (configured in `tsconfig.json` and `babel.config.js`).

## Key Notes

- The app is in Spanish — keep UI strings in Spanish.
- After every successful CRUD mutation (create, update, delete), show a confirmation message, per the rule in `design/CLAUDE.md`: call `notifySuccess({ title, subtitle, tone })` from `components/features/SuccessHost.tsx` (mounted once in `app/_layout.tsx`; it closes itself after `SUCCESS_DELAY_MS`, 900 ms). Use `tone: 'expense'` for deletes. Call it only when the hook reports success (the mutation returned the record, `true`, or didn't throw) — see `AccountsScreen`, `BudgetsScreen`, `CategoriesScreen`. Flows that swap their own content to `SuccessState` (`QuickAddForm`) keep doing so. Never use `Alert.alert` for a success message.
- All functions should be documented with TypeDoc comments.
- Currency is formatted as MXN (Mexican Peso) — see `utils/formatting.ts`.
- Date formatting helpers live in `utils/formatting.ts`: use `formatApiDate(date)` to serialize `Date` → `Y-m-d` string before sending in API payloads. Never define date formatters inline in services. `periodRange(period)` gives the start/end of the current budget period and `formatDateRange(start, end)` renders it.
- The plan wizard (`hooks/usePlanWizard.ts`, helpers in `utils/plan.ts`) has no backend resource of its own. It has three steps (period, income, split): step 1 picks or creates a budget period, without changing the period selected in the tabs. Its split step (step 3) rows are recurrent budgets from `useRecurrentBudgets` (`/recurrent-budgets`); finishing it sends the period, the income ("Ingreso del plan", in the account picked on step 2) and each row's amount in one `POST /wizard-budget` through `services/wizardService.ts` (online only); the server upserts the budgets and records the income. Its suggested split matches `PLAN_TEMPLATE` to recurrent budgets by name.
- UI components live in `components/ui/` (primitives) and `components/features/` (business components); screens in `screens/`, nav config in `navigation/`. Keep the flat root layout — do not introduce a `src/` folder.
- SQLite is initialized in the root layout; the Drizzle Studio plugin is available for DB inspection during development.
- New React Native Architecture is enabled (`app.json`).
