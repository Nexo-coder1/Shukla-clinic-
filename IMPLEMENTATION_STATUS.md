# Shukla Clinic — Implementation Status

Stack: React 18 + TypeScript + Vite + Tailwind CSS + React Router + TanStack Query +
Zod + Firebase (Auth, Firestore, Storage) with optional Cloud Functions.

Last verified: type check pass, production build pass, dev server on port 4000 serving
all routes.

## What is built

### Foundation

| Area | Status |
| --- | --- |
| Glacier Blue design tokens, Tailwind theme | Done |
| Light / Dark / Reading themes — token-driven, no white bleed, persisted before first paint, reduced-motion aware | Done |
| Self-hosted Inter + Noto Sans Devanagari variable fonts (100–900), language-aware per glyph; curated EN/HI translations (incl. module strings) | Done |
| Animation system (fade, scale, slide, toast, skeletons) | Done |
| UI kit: Button, Card, Input, Textarea, Badge, IconTile, Modal, Toast, EmptyState, Skeleton, StatCard, PageHeader, Spinner, SearchInput, DataTable, Tabs, ConfirmDialog, StatusBadge, CameraCapture | Done |
| Firebase init gated by `isFirebaseConfigured` | Done |
| Auth + role lookup from `users/{uid}`; `RequireRole` guards | Done |
| App shell: role-filtered sidebar, mobile drawer, colour icon tiles, theme/lang toggles | Done |
| Public site: hero, doctor, gallery, reviews, booking, feedback | Done |
| Live queue board, token tracking, patient access | Done |
| Staff sign-in, no-access page | Done |

### Modules

| Module | Route(s) | Status |
| --- | --- | --- |
| Dashboard | `/…/` | Done — live Firestore counts and today's snapshot |
| Appointments | `/…/appointments` | Done — requests, approval, day view, slot logic, duplicate-aware |
| Patients | `/…/patients` | Done — registration, search, camera photo, full history |
| Queue | `/…/queue` | Done — atomic tokens, call next, doctor state, breaks, track links |
| Consultations | `/…/consultations` | Done — vitals, notes, linked patient and prescription |
| Prescriptions | `/…/prescriptions` | Done — RX numbering, items editor, send to store, revisions, print |
| Medical Store | `/…/medical-store` | Done — dispense against prescription, FEFO batch pick |
| Inventory | `/…/inventory` | Done — medicines, batches, expiry, low stock, stock movements |
| Billing | `/…/billing` | Done — bill numbering, line items, totals, print |
| Payments | `/…/payments` | Done — append-only payments, partial settlement, history |
| Udhaar Khata | `/…/udhaar` | Done — customer ledgers, credit sales, repayments, balances |
| Reports | `/…/reports` | Done — date-range revenue, patients, sales, outstanding udhaar |
| Staff | `/…/staff` | Done — staff records, roles, activation |
| Settings | `/…/settings` | Done — clinic profile, timings, fees, doctor details, templates |

### Backend configuration

| File | Status |
| --- | --- |
| `firestore.rules` | Done — role-based, append-only ledgers, capability token `get`, public surface limited |
| `storage.rules` | Done — public tokenised reads, authenticated writes |
| `firestore.indexes.json` | Done — 14 composite indexes |
| `firebase.json` | Done — hosting (SPA rewrite), firestore, storage, functions |
| `functions/` | Done (optional) — `dailySummary` schedule, `onPrescriptionSent` |
| `.env.example` | Done |

### Documentation

| File | Status |
| --- | --- |
| `README.md` | Done |
| `PRD.md` | Done |
| `TRD.md` | Done |
| `FIREBASE_SCHEMA.md` | Done |
| `USER_ROLES.md` | Done |
| `WORKFLOWS.md` | Done |
| `SECURITY.md` | Done |
| `DEPLOYMENT.md` | Done |
| `TESTING.md` | Done |
| `IMPLEMENTATION_STATUS.md` | This file |

## Verification performed

```
npm run typecheck   → pass
npm run build       → pass
```

Build output (gzip): react ~60 kB, firebase ~196 kB, app ~71 kB, query ~9 kB, CSS ~6 kB.
Firebase is the largest chunk; it is isolated via `manualChunks` so app updates do not
re-download it.

Dev server (`npm run dev -- --port 4000 --host 0.0.0.0`) serves:
`/`, `/live-queue`, `/track/:id`, `/staff-access`, `/patient-access`, `/no-access`,
`/doctor/*`, `/reception/*`, `/medical/*`, `/owner/*`, `/superadmin/*`.

## Not implemented / deliberately excluded

- AI features of any kind (excluded by design).
- Automatic medicine substitution or automatic prescription finalisation.
- Mandatory patient accounts (patient access is optional, capability-link based).
- Automatic WhatsApp/SMS sending (a prefilled, staff-triggered message is used).
- Expense tracking / net profit, supplier ledger.
- Native mobile apps, QR codes on the public site.
- Full offline-first mode; Firestore offline persistence is not enabled.

## What is required before real use

1. Create a Firebase project and put the web config in `.env.local` (see
   `DEPLOYMENT.md`).
2. Enable Email/Password auth, Firestore and Storage.
3. Create the first `owner` user and `users/{uid}` document.
4. Deploy rules, indexes and storage; then deploy hosting.
5. Fill in real clinic details in Owner → Settings. The shipped doctor details are
   editable placeholders — no qualifications, registration numbers, phone numbers or
   fees have been invented.

## Theme & typography system

- All colour comes from CSS custom properties in `src/styles/globals.css`
  (`--bg`, `--surface`, `--card`, `--fg`, `--muted`, `--muted-fg`, `--border`,
  `--primary`, `--primary-strong`, `--accent`, `--success`, `--warning`,
  `--danger`, `--overlay`, `--shadow`). Tailwind maps them via
  `rgb(var(--token) / <alpha-value>)`, so `bg-card`, `text-foreground`, `border-border`
  etc. are automatically correct in every theme.
- No component hardcodes white, black or a fixed hex colour. The only literal
  colours are inside the printed-document stylesheet, which is always light.
- `ThemeProvider` applies the theme in `useLayoutEffect` (before paint) and an
  inline script in `index.html` sets the class + background before React mounts,
  so refreshing or navigating never flashes white.
- Fonts are bundled from `@fontsource-variable/inter` and
  `@fontsource-variable/noto-sans-devanagari` (no Google Fonts request at runtime).
  The global stack is `Inter Variable, Inter, Noto Sans Devanagari Variable, …`;
  Inter covers Latin and Noto covers Devanagari via `unicode-range`, so mixed
  Hindi + English text renders correctly with one font-family declaration.
- Weights used: 400 regular body, 500 medium, 600 semibold, 700 bold.
- Printed prescriptions and receipts embed the same two fonts so documents match
  the app.

## Suggested next improvements

- Add Vitest and rules-emulator tests (see `TESTING.md` §1–2).
- Enable Firebase App Check before public launch.
- Add pagination/virtualisation to very large patient and payment lists.
- Add CSV export for reports and daily closing.
- Rename `package.json` name from `sokla-clinic` to `shukla-clinic` (cosmetic).
