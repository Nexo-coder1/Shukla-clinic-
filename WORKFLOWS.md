# Workflows & Automation

All automation is conventional, rule-based logic — no AI, no external services.

## Appointment → Queue

1. **Online booking** (public): creates `appointments` with `status: requested`, `source: online`.
2. **Reception** confirms or checks in. Check-in calls `issueToken()`:
   - transaction increments `counters/token_{date}`,
   - creates a `queueTokens` document,
   - marks the appointment `checked-in` with the token number.
3. **Walk-ins** are issued a token directly.
4. **Duplicate booking detection**: same phone + same date shows a warning path (slot capacity in `suggestSlots`).
5. **Emergency priority**: tokens carry `priority: emergency`; `callNext()` sorts emergency first, then token number, and writes an audit entry.
6. **Late / no-show**: reception marks the appointment `no-show` or cancels it; the token can be skipped.

## Live queue & estimates

- `queueStats/{date}` stores `waiting` and `currentToken`, recomputed after every queue mutation with count aggregations.
- Estimated wait = `waiting × avgMinutes` (default 12 min), displayed on the public live page and tracking page.
- Patients-ahead = `tokenNumber − currentToken − 1` (never negative).
- Doctor status (`available`, `in-consultation`, `break`, `unavailable`, `closed`) is public.

## Consultation → Prescription → Medical store

1. Doctor opens a consultation (from the queue or patient list).
2. Complaints/symptoms/diagnosis/advice can be dictated (browser speech) and edited manually.
3. Medicines are added with dosage, frequency, duration, food timing, quantity.
4. **Draft** saves `consultations.status = draft`; **Finalize** sets `completed` and creates a prescription.
5. `createPrescription()` generates `RX-YYYY-NNNN` in a transaction and sets `status: sent`.
6. The queue token is marked `completed`; a notification document is created for the medical role.
7. **Revisions** are append-only: a `prescriptionRevisions` document plus an updated live prescription.
8. **Substitution**: medical staff request a change; the prescription shows `substitutionRequest`; the doctor approves/rejects (audit logged). Medical staff cannot substitute unilaterally.

## Dispensing & stock

1. Medical store sees the inbox (`sent → preparing → ready`).
2. Dispense validates each medicine: matching master record, non-expired batches only, FEFO order.
3. Each batch deduction is a transaction that also writes a `stockMovements` record.
4. Prescription → `dispensed`; a bill is created automatically with batch MRP prices.
5. Expired batches are excluded from dispensing and flagged in inventory/reports.
6. Low stock = available quantity ≤ `reorderLevel`. Near expiry = within 60 days.

## Billing & Udhaar

- `createBill()` transaction: increments `counters/bill_{year}`, writes the bill, updates `customerLedgers`, writes a `ledgerEntries` record.
- `recordPayment()` transaction: validates `0 < amount ≤ balance`, updates paid/balance/status, appends a `payments` document, updates the ledger and appends a ledger entry.
- **Remaining balance = total − sum(successful payments)**. History is append-only; corrections require new adjustment entries.
- WhatsApp reminders open a prefilled editable message — no automatic sending.

## Owner analytics

- Today's collection = sum of today's payments.
- Patients/appointments today from date fields.
- Peak hours from today's token creation timestamps.
- Low-stock and expiry alerts from inventory.
- No profit figures are shown (no expense tracking).

## Audit & notifications

- Sensitive actions write `auditLogs` with actor UID/email.
- In-app notifications are documents; FCM push requires service-worker + config work (see IMPLEMENTATION_STATUS).
