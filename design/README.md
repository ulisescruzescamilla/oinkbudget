# OinkBudget Design Prototype

This folder contains the design prototype for the OinkBudget app, built with HTML/JSX.
All UI changes should first exist in this prototype before being implemented in React Native.

## Structure

- `OinkBudget.html` - Main screen prototype
- `OinkBudget App Icon.html` - App icon specification
- `OinkBudget Icon Export.html` - Icon export specs
- `OinkBudget Offline.html` - Offline mode screen
- `OinkBudget Plan Wizard.html` - Plan wizard flow
- `OinkBudget Standalone Source.html` - Standalone source view
- `src/app.jsx` - Main app component
- `src/icons.jsx` - Icon components
- `src/picker.jsx` - Category picker
- `src/quickadd.jsx` - Quick add form
- `auth.jsx` - Authentication (splash + login)
- `auth.css` - Authentication styles

## UI Rules (from CLAUDE.md)

1. **No design, no implementation** - Every new feature must exist in `design/` first
2. **Keep them in sync** - If implementation forces deviation, update `design/` to match
3. **Follow `design/CLAUDE.md`** - UI rules apply to the app too
4. **Spanish strings** - UI text is in Spanish

## Authentication

The `auth.jsx` and `auth.css` files contain the splash screen and login form prototype.
These were ported to React Native as `components/ui/HeroBackground.tsx`,
`components/features/LoginForm.tsx`, `screens/LoginScreen.tsx`, and `app/login.tsx`.

## Design System

- **Colors**: Aurora tokens (`primary`, `income`, `expense`, `surface`, `card`, `text`, `muted`, `border`)
- **Font**: Plus Jakarta Sans (`font-display`/`font-bold`/`font-semibold`/`font-sans`)
- **Dark mode**: Toggles via NativeWind `useColorScheme()`
- **Components**: Custom primitives in `components/ui/` (no component library)

## Workflow

1. Add/change prototype in `design/`
2. Port layout, strings, spacing, colors and states to React Native
3. Update `design/` to match any implementation deviations
4. Never invent UI directly in React Native without a design prototype
