# PRD — Shukla Clinic

## 1. Product

An integrated clinic + medical store management system for Shukla Clinic (Dr. Ravi Shukla, Sahpau, Hathras, UP). One website, one connected backend, separate secure workspaces.

## 2. Users

- **Patients** — no account; book appointments, watch the live queue, track their token, leave feedback.
- **Reception** — register patients, manage appointments, issue tokens, run the queue.
- **Doctor** — consult, diagnose, prescribe, revise, send to medical store.
- **Medical store** — receive prescriptions, prepare, dispense, manage stock, bill.
- **Owner / Admin** — settings, staff, reports, moderation, audit, backup.
- **Developer Super Admin** — privileged system administration.

## 3. Functional requirements

### Public website
Branded home, doctor profile and gallery, services, clinic info, approved reviews, online appointment request, live queue, feedback.

### Patient portal (no login)
Online booking, live queue (aggregate), token tracking via capability link, feedback, clinic info. No private records are public.

### Appointments
Create (walk-in/online), confirm, check-in with token, no-show, cancel; duplicate detection for online requests; slot suggestion.

### Queue
Atomic daily token numbers, combined appointment + walk-in queue, emergency priority, call next / recall / skip / complete, doctor status, live stats, estimated wait.

### Doctor
Patient search and history, consultation notes, voice dictation with manual correction, prescription builder with medicine autocomplete, draft/finalize, unique prescription numbers, revisions, PDF/A4 print, transfer to medical store, follow-up suggestion.

### Medical store
Prescription inbox, preparation status, batch-aware dispensing with FEFO and expiry blocking, automatic stock deduction and movements, substitution request requiring doctor approval, automatic bill on dispense.

### Billing & Udhaar
Auto bill numbers, subtotal/discount/tax/total, partial payments, append-only payment history, customer ledgers, due tracking, receipts, editable WhatsApp reminder.

### Owner
Dashboard and analytics, staff accounts and roles, clinic/doctor settings, gallery, feedback moderation, WhatsApp templates, audit logs, JSON backup export.

## 4. Non-functional

- Responsive (mobile → desktop), light/dark/reading modes, EN/HI, reduced-motion support.
- Low-end Android friendly: small bundles, lazy vendor chunks, lightweight animations.
- Security: backend-authorised roles, Firestore/Storage rules, audit logs, no service keys in the client.

## 5. Out of scope

AI features, automatic medicine substitution, automatic prescription finalisation, mandatory patient accounts, automatic WhatsApp/SMS APIs, expense tracking/net profit, supplier ledger, native apps.
