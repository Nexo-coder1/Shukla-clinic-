# Shukla Clinic

Clinic and medical store management system for **Shukla Clinic — Dr. Ravi Shukla**, Sahpau, in front of Hathras Block, Uttar Pradesh, India.

A single integrated web application with a public website, patient portal (no login), doctor panel, reception panel, medical store panel, owner/admin panel and a developer super-admin panel.

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zod
- **Backend:** Firebase (Authentication, Cloud Firestore, Cloud Storage, optional Cloud Functions)
- **Design:** Glacier Blue palette, self-hosted Inter + Noto Sans Devanagari variable fonts (language-aware per glyph), light / dark / reading modes, EN + HI

## Features

| Module | Status |
| --- | --- |
| Public website (home, doctor profile, gallery, reviews, online booking) | Implemented |
| Live queue page + capability-based token tracking | Implemented |
| Patient portal hub (booking, queue, feedback) | Implemented |
| Staff authentication + role-based routing | Implemented |
| Appointments (book, confirm, check-in, no-show, cancel) | Implemented |
| Patients (register, photo capture, history) | Implemented |
| Queue management (tokens, call next, recall, skip, complete, emergency) | Implemented |
| Doctor panel (consultation, prescriptions, revisions, voice input) | Implemented |
| Medical store (prescription inbox, dispensing, stock deduction, substitution approval) | Implemented |
| Inventory (medicines, batches, expiry, low-stock, movements) | Implemented |
| Billing (auto numbers, tax/discount, receipts, partial payments) | Implemented |
| Payments (append-only ledger) + Udhaar Khata | Implemented |
| Reports (daily collection, peak hours, alerts) | Implemented |
| Staff management + Settings (clinic, gallery, feedback moderation, templates, audit, backup) | Implemented |
| Cloud Functions (scheduled summary, prescription notification) | Optional — requires Blaze plan |
| FCM push notifications | Not yet — in-app notification documents only |

## Getting started

```bash
npm install
cp .env.example .env      # fill in your Firebase web config (optional for demo)
npm run dev               # http://localhost:4000
```

Create the staff accounts and `users/{uid}` role documents as described in
[USER_ROLES.md](USER_ROLES.md), then deploy rules with `firebase deploy --only firestore,storage`.

### Demo Mode

If Firebase is **not** configured, the app automatically runs in **Demo Mode** on a
localStorage-backed sample database, so every screen works without any backend.

- Open **Staff Access** and pick a role (Owner, Doctor, Reception, Medical Store,
  Super Admin). Demo password: `demo1234`.
- All data is fictional sample data. Use the **Reset demo data** button in the
  amber banner to restore the seed.
- Public booking, live queue and token tracking work end-to-end in demo mode.
- Add `VITE_FIREBASE_*` values to `.env` to switch to real Firebase — no code changes needed.

## Scripts

- `npm run dev` — Vite dev server on port 4000
- `npm run build` — type-check and production build
- `npm run typecheck` — TypeScript only
- `npm run preview` — preview the build

## Documentation

- [PRD.md](PRD.md) — product requirements
- [TRD.md](TRD.md) — technical design
- [FIREBASE_SCHEMA.md](FIREBASE_SCHEMA.md) — collections and fields
- [USER_ROLES.md](USER_ROLES.md) — roles and permissions
- [WORKFLOWS.md](WORKFLOWS.md) — business workflows and automation rules
- [SECURITY.md](SECURITY.md) — security model and rules
- [DEPLOYMENT.md](DEPLOYMENT.md) — Firebase setup and deployment
- [TESTING.md](TESTING.md) — test plan and results
- [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) — what is done and what remains

## Notes

- No AI features are used. All "smart" behaviour is rule-based and transactional.
- Never invent doctor credentials, fees or contact details; manage them in **Owner → Settings**.
- Patient medical records are staff-only. Public token tracking uses an unguessable capability link.
