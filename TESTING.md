# Shukla Clinic — Testing

## 1. Automated checks

| Command | What it covers |
| --- | --- |
| `npm run typecheck` | Full TypeScript check (`tsc --noEmit`) over the app |
| `npm run build` | Type check + production Vite build; catches bundling/import errors |
| `firebase deploy --only firestore:rules --dry-run`* | Rules compile |

\* Requires a linked Firebase project. Rules can also be pasted into the console Rules
Playground.

There is currently **no unit-test runner** in the project (no Vitest/Jest). The domain
logic that most needs tests — atomic counters, FEFO stock deduction, ledger balances —
is written as pure-ish functions in `src/services/*` and can be unit-tested by adding
Vitest. Until then, the manual scenarios below are the acceptance suite.

### Suggested first tests to add

1. `nextCounter` returns strictly increasing numbers under concurrent calls.
2. FEFO batch picker chooses the earliest non-expired batch and refuses expired stock.
3. `billing` totals: line discounts, tax, partial payment, outstanding balance.
4. Ledger balance = opening + charges − payments.
5. Queue `callNext` skips no-show/cancelled tokens and is idempotent.

## 2. Rules testing (Firebase emulator)

Add the emulator suite and a small rules test file when CI is introduced:

```bash
npm install -D @firebase/rules-unit-testing vitest
firebase emulators:start --only firestore,auth,storage
```

Assertions to encode (from `SECURITY.md`):

- Unauthenticated read of `patients` fails; unauthenticated `get` of a `queueTokens`
  document succeeds while `list` fails.
- `reception` cannot create `prescriptions`; `doctor` can.
- `payments` and `ledgerEntries` reject `update` and `delete`.
- `owner` cannot change their own role.
- Anonymous appointment create only allowed with `status: 'requested'`,
  `source: 'online'`.
- Anonymous feedback create only allowed with `status: 'pending'`, rating 1–5.

## 3. Manual acceptance scenarios

Run these against a staging Firebase project before go-live. Use one browser per role
(or separate profiles) so sessions do not collide.

### 3.1 Public site

- [ ] Home page loads with hero, doctor card, timings, gallery, reviews.
- [ ] Placeholder doctor details are clearly editable placeholders, not invented facts.
- [ ] Online appointment form validates name/phone/date and writes a `requested`
      appointment; success toast shown.
- [ ] Feedback form validates rating 1–5 and shows only approved reviews publicly.
- [ ] `/live-queue` shows current token, waiting count and doctor status.
- [ ] Language toggle switches EN ↔ HI on public and staff screens; theme toggle
      cycles light / dark / reading and persists after reload.

### 3.2 Reception

- [ ] Sign in at `/staff-access`; reception lands on `/reception` and cannot open
      `/owner` or `/medical` URLs.
- [ ] Approve a requested appointment; it appears in the day's list.
- [ ] Register a new patient, including camera capture with preview/retake/confirm.
- [ ] Issue a queue token; token number increments and does not duplicate under a
      second tab.
- [ ] Copy the track link and open `/track/:id` in a private window; the token shows
      without any login.
- [ ] Search patients by name and phone.

### 3.3 Doctor

- [ ] Call next patient; only waiting tokens are eligible; the board updates live.
- [ ] Mark a break / resume; public board reflects the change.
- [ ] Record a consultation with vitals and notes; saved to the patient history.
- [ ] Create a prescription; add medicines, dosage, duration; save as draft, then send
      to store. Prescription number is unique.
- [ ] Revise a sent prescription; a revision entry is appended and the original remains
      in history.
- [ ] Print a prescription; layout is readable and uses clinic header from settings.

### 3.4 Medical store / inventory

- [ ] Add a medicine with two batches and different expiry dates.
- [ ] Dispense against a prescription; stock deducts from the earliest non-expired
      batch (FEFO).
- [ ] Attempt to dispense expired stock — blocked with a clear message.
- [ ] Attempt to dispense more than available — blocked.
- [ ] Record a stock adjustment; a `stockMovements` entry is created and cannot be
      edited or deleted.
- [ ] Low-stock and near-expiry lists match the configured thresholds.

### 3.5 Billing & payments

- [ ] Create a bill with multiple line items; totals and rounding are correct.
- [ ] Take a partial payment; bill shows the outstanding balance.
- [ ] Take the remaining payment; bill closes.
- [ ] Open `payments` history: entries are append-only; no edit/delete controls.
- [ ] Print a receipt on 80 mm and A4; amounts and clinic header are correct.

### 3.6 Udhaar khata

- [ ] Add a credit sale; the customer ledger balance increases.
- [ ] Record a repayment; balance decreases and an entry is appended.
- [ ] Ledger balance equals opening + charges − payments for a sample customer.
- [ ] Overpayment is either rejected or shown as advance — behaviour matches the UI
      copy.

### 3.7 Owner

- [ ] Dashboard counts match the underlying collections.
- [ ] Reports: day range, revenue, patient counts, medicine sales, outstanding udhaar.
- [ ] Staff management: create/deactivate a staff record; role changes take effect on
      next sign-in.
- [ ] Settings: edit clinic name, address, phone, timings, fees, and doctor details;
      public site reflects changes immediately.
- [ ] Audit log lists recent sensitive actions and is read-only.

### 3.8 Cross-cutting

- [ ] Every icon sits on a colourful tile; no bare grey icons.
- [ ] Empty, loading and error states appear for each list (throttle network to see
      skeletons).
- [ ] Reduced-motion OS setting disables non-essential animation.
- [ ] Mobile: sidebar becomes a drawer; tables scroll or paginate; forms remain usable
      at 360 px width.
- [ ] Deep-linking to a panel route while signed out redirects to `/staff-access` and
      returns after login.
- [ ] No AI features anywhere; no automatic medicine substitution without explicit
      staff action.

## 4. Regression checklist after changes

1. `npm run typecheck`
2. `npm run build`
3. Sign in as each of the five roles and open every sidebar item once.
4. Create one token, one prescription, one bill, one payment on staging.
5. Re-check `/`, `/live-queue`, `/track/:id` in a signed-out window.

## 5. Known limitations

- Printing depends on browser print CSS; exact margins vary by printer driver.
- Camera capture requires HTTPS (works on the Firebase Hosting domain, not plain HTTP
  LAN addresses).
- Realtime updates require an active Firestore connection; offline writes queue and
  sync when reconnected, but there is no full offline-first mode.
- Cloud Functions are optional; without them there is no scheduled server-side report.
