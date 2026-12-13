# Shukla Clinic — Implementation Status

Stack: React + TypeScript + Vite + Tailwind CSS + Firebase (Auth, Firestore, Storage) + React Router + TanStack Query + Zod.

## Phase 1 — Foundation (implemented)

| Area | Status |
| --- | --- |
| Glacier Blue design tokens, Tailwind theme | Implemented |
| Light / Dark / Reading themes (persisted, reduced-motion aware) | Implemented |
| Inter + Noto Sans Devanagari, EN/HI centralized translations | Implemented |
| Animation system (fade, scale, slide, toast, skeletons) | Implemented |
| UI kit: Button, Card, Input, Badge, IconTile, Modal, Toast, Empty/Skeleton states | Implemented |
| Public website (hero, services, clinic info, online appointment request → Firestore) | Implemented |
| Staff sign-in (Firebase email/password) + role lookup from `users/{uid}` | Implemented |
| Role-based routing for doctor / reception / medical / owner / superadmin | Implemented |
| App shell: sidebar nav (role-filtered, colour icon tiles), mobile drawer, toggles | Implemented |
| Dashboard with real Firestore count aggregations | Implemented |
| Firebase config via `VITE_FIREBASE_*` env vars | Implemented |
| `firestore.rules`, `storage.rules`, `firebase.json`, indexes stub | Implemented (needs hardening review) |

## Phase 2+ — Modules (pending)

Appointments, Patients, Queue, Consultations, Prescriptions, Medical Store, Inventory, Billing, Payments, Udhaar Khata, Reports, Staff Management, Settings currently render honest "not yet connected" empty states (`ModulePage`).

## Requires Firebase configuration

1. Create a Firebase project and web app; copy the config into `.env` / `.env.local`.
2. Enable Email/Password auth; create staff accounts.
3. Create `users/{uid}` documents with a `role` field (`doctor` | `reception` | `medical` | `owner` | `superadmin`).
4. Deploy `firestore.rules`, `storage.rules`, `firestore.indexes.json` (`firebase deploy --only firestore,storage`).
5. Optional: Cloud Functions, FCM, App Check (not yet implemented).

## Verification performed

- `npm run typecheck` — pass
- `npm run build` — pass (vendor chunks split)
- Dev server on port 4000 with external preview hosts (`allowedHosts: true`) — `/`, `/staff-access`, `/patient-access`, `/doctor`, `/owner` return 200
