# Shukla Clinic — Deployment

Step-by-step guide to take the app from this repository to a live Firebase project.
No prior Firebase experience is assumed.

## 0. Prerequisites

- Node.js 20 LTS and npm.
- A Google account (for Firebase).
- A Firebase project on the **Spark (free)** plan. Cloud Functions are optional and
  require **Blaze (pay-as-you-go)**.

## 1. Install and run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values from step 2
npm run dev                  # http://localhost:4000
```

The app runs without Firebase configured — it shows a clear "connect Firebase" notice
instead of crashing — but no data will persist until step 2 is complete.

## 2. Create the Firebase project

1. Go to <https://console.firebase.google.com> → **Add project**. Name it e.g.
   `shukla-clinic`.
2. In **Project settings → General → Your apps**, add a **Web** app.
3. Copy the `firebaseConfig` values into `.env.local`:

   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=shukla-clinic.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=shukla-clinic
   VITE_FIREBASE_STORAGE_BUCKET=shukla-clinic.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```

   These are public identifiers, not secrets. Never add service-account keys here.

4. **Authentication → Sign-in method** → enable **Email/Password**. Disable
   "Enable creating accounts" for public signup if offered; staff accounts are created
   by the owner.
5. **Firestore Database** → **Create database** → start in **production mode**, choose
   the region closest to the clinic (e.g. `asia-south1`).
6. **Storage** → **Get started** → production mode, same region.

## 3. Create the first owner account

Chicken-and-egg problem: roles live in Firestore, but rules need a role to write.

1. **Authentication → Users → Add user** with the owner's email and a strong password.
   Copy the generated **UID**.
2. **Firestore → Start collection** `users` → document ID = that UID → fields:

   | Field | Type | Value |
   | --- | --- | --- |
   | `email` | string | owner's email |
   | `name` | string | owner's name |
   | `role` | string | `owner` |
   | `active` | boolean | `true` |

3. Sign in at `/staff-access`. You should land on `/owner`.
4. Use **Staff Management** to create further accounts, then repeat the `users/{uid}`
   document step (or add the doc first, then create the auth user).

> A `superadmin` role exists for whoever maintains the deployment. It has the same
> access as owner plus the ability to edit roles freely.

## 4. Deploy rules, indexes and storage

Install the CLI once:

```bash
npm install -g firebase-tools
firebase login
firebase use --add          # select your project, alias it "default"
```

Deploy backend configuration:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Indexes take a few minutes to build. The Firestore console will show their status; the
app's first queries may fail until they are ready.

## 5. Deploy the web app

```bash
npm run build
firebase deploy --only hosting
```

`firebase.json` rewrites all routes to `index.html` for the SPA, serves `dist/`, and
sets cache-friendly hosting defaults. The deploy prints your live URL, typically
`https://<project-id>.web.app`.

### Custom domain (optional)

**Hosting → Add custom domain**, e.g. `shuklaclinic.in`, and follow the DNS
instructions. After the domain is live, add it to the API key's HTTP referrer
restrictions (see `SECURITY.md`).

## 6. Optional: Cloud Functions

Numbering, stock deduction, payments and queue tokens all run in atomic client-side
transactions, so the app works on Spark. The functions add:

- `dailySummary` — scheduled 22:00 daily report written to `dailyReports/{date}`.
- `onPrescriptionSent` — in-app notification to the medical counter.

To enable:

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

This requires the Blaze plan. Set the functions region if you are outside
`us-central1` by adding `region` options in `functions/src/index.ts`.

## 7. Environment variables

| Variable | Required | Where |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | yes | `.env.local` |
| `VITE_FIREBASE_AUTH_DOMAIN` | yes | `.env.local` |
| `VITE_FIREBASE_PROJECT_ID` | yes | `.env.local` |
| `VITE_FIREBASE_STORAGE_BUCKET` | yes | `.env.local` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | yes | `.env.local` |
| `VITE_FIREBASE_APP_ID` | yes | `.env.local` |
| `VITE_BASE_PATH` | no | defaults to `/`; set only for sub-path hosting |

Vite bakes `VITE_*` values into the build at build time. Rebuild after changing them.

## 8. Go-live checklist

- [ ] `.env.local` filled and `npm run build` succeeds.
- [ ] Rules and indexes deployed; indexes show "Enabled".
- [ ] Owner account can sign in and reach `/owner`.
- [ ] Reception / doctor / medical test accounts created with correct roles.
- [ ] Clinic settings filled in (name, address, phone, timings, fees) — these are the
      placeholders the app ships with, not real credentials.
- [ ] A test patient, appointment, token, prescription, bill and payment complete
      end-to-end.
- [ ] Public home page, `/live-queue`, `/track/:id` load on the live domain.
- [ ] App Check enabled and API key restricted (recommended before public launch).
- [ ] Daily Firestore backup enabled (Firestore → Backups) and budget alerts set.

## 9. Rollback

Firebase Hosting keeps every release. **Hosting → Release history → Rollback** to a
previous version instantly. For rules, redeploy the previous `firestore.rules` from git.
Firestore has no automatic schema rollback — export data before structural changes.

## 10. Hardware notes

- The app is a responsive web app; it runs on any modern Android/iOS browser.
- For the front desk, a desktop/laptop with Chrome is recommended for printing.
- Thermal receipt printers: use the browser print dialog with the receipt layout; set
  margins to none and paper to 80 mm. Prescription PDFs print on A4/A5.
- Camera capture (patient photo) requires HTTPS and user permission; it degrades to a
  file picker where the camera is unavailable.
