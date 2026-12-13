# Shukla Clinic — Security

This document describes how the application protects patient data, staff accounts and
financial records. It is the source of truth for the rules in `firestore.rules`,
`storage.rules` and the client-side guards in `src/`.

## 1. Threat model

| Asset | Risk | Mitigation |
| --- | --- | --- |
| Patient medical records | Unauthorised reading | All clinical collections are staff-only; no public read path |
| Prescriptions | Tampering after issue | Revisions are append-only; issued documents are immutable in the UI |
| Payments / Udhaar | Editing or deleting history | `payments`, `ledgerEntries`, `stockMovements` are append-only in rules |
| Staff accounts | Privilege escalation | Roles live in `users/{uid}` and are never self-assigned; only owner/superadmin can write |
| Queue tokens | Enumerating patients | `get` by unguessable document ID only; `list` is staff-only |
| Photos & PDFs | Guessable URLs | Firebase download URLs carry unguessable tokens; write requires auth |
| Audit trail | Covering tracks | `auditLogs` create-only, owner-read-only, no update/delete |

Out of scope: full HIPAA/GDPR certification. This is a single-clinic deployment with a
small, known staff. The controls below are proportionate to that.

## 2. Authentication

- Firebase Email/Password only. No public self-signup for staff.
- The owner creates staff accounts in the Firebase console (or via Staff Management
  once an account exists) and sets a matching `users/{uid}` document with `role`.
- Client auth state is provided by `src/auth/AuthProvider.tsx`. If the `users/{uid}`
  lookup fails, the role is treated as `null` and the user is denied access rather than
  defaulting to a privileged role.
- Route protection is defence-in-depth: `RequireRole` hides panels, but the real
  boundary is Firestore rules. A crafted request cannot read data the rules deny.

### Roles

`doctor`, `reception`, `medical`, `owner`, `superadmin`. See `USER_ROLES.md` for the
full permission matrix.

## 3. Firestore rules (`firestore.rules`)

Key decisions:

- **Role source of truth.** `role()` reads `users/{request.auth.uid}.data.role` via
  `get()`. Roles cannot be written by the user themselves except by a superadmin, and an
  owner may not change their own role (prevents accidental lockout / escalation).
- **Public surface is minimal.** Only these collections have any `allow read: if true`:
  - `clinicSettings` — clinic name, address, timings, public content.
  - `queueStats` — aggregate counts for the live queue board.
  - `doctorStatus` — available / on-break / closed for the public board.
  - `feedback` — read only where `status == 'approved'`.
- **Anonymous create paths are constrained.** Online appointment requests must be
  `status == 'requested'` and `source == 'online'`. Feedback must be `pending` with a
  rating between 1 and 5. Nothing else can be created without auth.
- **Capability links.** `queueTokens` allow `get: if true` but `list: if isStaff()`.
  A token document ID is a long random ID; possession of the link is the capability.
  The public `/track/:id` page only fetches that one document.
- **Append-only history.** `payments`, `ledgerEntries`, `stockMovements`,
  `prescriptionRevisions` and `auditLogs` allow `create` but never `update`/`delete`.
  Corrections are made by posting a compensating entry, which keeps the books honest.
- **Fallback deny-by-default.** Unknown collections fall through to `isStaff()`; there
  is no unauthenticated catch-all.

### Rule testing checklist

Run these in the Firebase console Rules Playground or the emulator before go-live:

1. Unauthenticated `list` on `patients` → denied.
2. Unauthenticated `get` on a known `queueTokens/{id}` → allowed; `list` → denied.
3. `reception` creating a `prescription` → denied (doctor/medical/owner only).
4. `medical` updating an existing `payment` → denied.
5. `owner` updating their own `users/{uid}.role` → denied.
6. Anonymous creating an `appointment` with `status: 'confirmed'` → denied.

## 4. Storage rules (`storage.rules`)

- Reads are public because all objects are served through tokenised download URLs
  (patient photos, gallery images, prescription PDFs). URLs are not enumerable.
- Writes require an authenticated user. Only staff can authenticate, so uploads are
  staff-only in practice.
- **Do not** store secrets, ID scans or anything beyond what the clinic needs in
  Storage. Keep uploads under the documented paths in `FIREBASE_SCHEMA.md`.

If you later need stricter isolation (for example per-patient folders), replace the
catch-all with per-path rules and re-test with the emulator.

## 5. Client-side safeguards

- No secrets in the bundle. Only `VITE_FIREBASE_*` public web config values are used;
  these are not secrets by design. Service-account keys and admin SDK credentials must
  never be added to `.env` for the web app.
- `isFirebaseConfigured` gates every Firestore call, so a misconfigured build fails
  closed with a clear message instead of silently writing to the wrong project.
- All money and stock mutations run inside Firestore transactions
  (`runTransaction`) so concurrent tills cannot double-count.
- Counter documents (`counters/*`) are incremented transactionally to avoid duplicate
  bill / prescription / token numbers.

## 6. Privacy commitments

- There is no public medical record page. A patient reaches their token only through a
  time-limited capability link.
- Patient accounts are optional; the clinic can operate walk-in only.
- Medical text is never machine-translated. Hindi strings are curated in
  `src/i18n/`, not generated at runtime.
- No third-party analytics or ad SDKs are loaded.

## 7. Operational hardening

- Enable **App Check** (reCAPTCHA Enterprise for web) before public launch to reduce
  abuse of the anonymous appointment/feedback create paths.
- Enable **Firebase Authentication email enumeration protection**.
- Restrict the Firebase web API key by HTTP referrer to the production hosting domain.
- Turn on **budget alerts** and Firestore daily spend limits.
- Review `auditLogs` periodically; the owner can read them from the console.
- Rotate staff passwords on departure and delete the corresponding `users/{uid}` doc.

## 8. Incident response

1. Disable the affected account in Firebase Authentication.
2. Remove or downgrade the `users/{uid}` role document.
3. Review `auditLogs` for the affected window.
4. If data was exposed, export affected records, notify the clinic owner, and rotate
   any capability links by re-issuing queue tokens.
