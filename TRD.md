# TRD — Shukla Clinic

## Architecture

```
Browser (React SPA)
  ├─ React Router routes per role panel
  ├─ TanStack Query client (server state)
  ├─ Firebase SDK (Auth, Firestore, Storage)
  └─ Realtime listeners (onSnapshot)
        │
Firebase project
  ├─ Authentication (email/password for staff)
  ├─ Cloud Firestore (primary database, transactions)
  ├─ Cloud Storage (photos, gallery)
  └─ Cloud Functions (optional: scheduled summary, notifications)
```

## Frontend structure

```
src/
  app routing        App.tsx
  auth/              AuthProvider, RequireRole
  components/
    layout/          AppShell, sidebar nav, toggles
    ui/              Button, Card, Input, DataTable, Modal, Toast, CameraCapture…
    prescriptions/   prescription item editor + dictation
    billing/         payment modal
    public/          feedback form
  hooks/             useCollection, useDoc, useCollectionCount, useSpeech
  i18n/              translations + modules, LanguageProvider
  lib/               firebase, firestore helpers, print, storage, status, utils
  pages/             one folder per module
  services/          domain logic + transactions
  theme/             ThemeProvider (light/dark/reading)
  types/             models
```

## Key design decisions

1. **Atomic client transactions** for tokens, bills, payments, stock deduction and ledger updates. Cloud Functions are optional because Firestore transactions are atomic and the rules enforce role authorisation.
2. **Counter documents** (`counters/*`) generate sequential token/bill/prescription numbers inside transactions.
3. **Capability-based token tracking**: `queueTokens/{uuid}` allows a public single-document `get`, so a shared link exposes one token only; listing remains staff-only.
4. **Public aggregates**: `queueStats/{date}` and `doctorStatus/current` are public reads; no PII.
5. **Append-only financial data**: payments, ledger entries, stock movements and prescription revisions cannot be updated or deleted by rules.
6. **Roles stored in `users/{uid}`**, read by rules — never trusted from the client.
7. **Themes via CSS variables** on `<html>` (`light`, `dark`, `reading`) with Tailwind tokens.

## Data flow examples

- **Check-in:** `issueToken()` → transaction increments `counters/token_{date}`, creates `queueTokens`, marks appointment `checked-in` → `recomputeQueueStats()` updates `queueStats/{date}`.
- **Payment:** `recordPayment()` → transaction reads bill, validates amount, updates paid/balance/status, creates `payments`, updates `customerLedgers`, creates `ledgerEntries`.
- **Dispense:** validate batches (FEFO, not expired) → `deductFromBatch()` per batch (transaction + `stockMovements`) → prescription `dispensed` → `createBill()`.

## Validation

- Zod for the public booking form; explicit field validation in staff forms; Firestore rules validate critical shapes.

## Performance

- Vendor chunk splitting (react / firebase / query).
- Realtime listeners limited with `limitTo` and date filters.
- Count aggregations (`getCountFromServer`) for dashboard tiles.
- Images resized to ≤720px before upload; skeleton loaders everywhere.
