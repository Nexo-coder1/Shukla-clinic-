<p align="center">
  <img src="assets/banner.svg" alt="Medstore App banner" width="100%" />
</p>

<h1 align="center">Medstore App</h1>

<p align="center">
  <b>Dawai dukan ka digital saathi</b>: stock, billing, udhaar, expiry tracking, aur QR se
  customer ki dawa maang, sab ek jagah.
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" />
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Firestore%20%7C%20Auth-FFCA28?logo=firebase&logoColor=black" />
  <img alt="Cloudflare" src="https://img.shields.io/badge/Cloudflare-Pages%20%7C%20Workers-F38020?logo=cloudflare&logoColor=white" />
  <img alt="Status" src="https://img.shields.io/badge/status-pilot-0F766E" />
  <img alt="License" src="https://img.shields.io/badge/license-proprietary-lightgrey" />
</p>

---

## Table of contents

1. [Overview](#overview)
2. [Key features](#key-features)
3. [Architecture](#architecture)
4. [Repository structure](#repository-structure)
5. [How it works](#how-it-works)
6. [Tech stack](#tech-stack)
7. [Getting started](#getting-started)
8. [Environment variables](#environment-variables)
9. [Scripts](#scripts)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Data model (summary)](#data-model-summary)
13. [Security](#security)
14. [Compliance](#compliance)
15. [Documentation](#documentation)
16. [Roadmap](#roadmap)
17. [Contributing](#contributing)
18. [License](#license)

---

## Overview

Medstore App chhoti aur madhyam medical stores (chemists) ke roz ke kaam ko aasan banata hai, aur customers ko ye batata hai ki dukan kab khuli hai aur dawa milegi ya nahi.

| For | Problem | Solution |
|---|---|---|
| **Dukandaar** | Phone calls, register, galat hisaab, expiry ka nuksaan | Billing, stock, expiry alerts, udhaar, reports |
| **Customer** | Raat me dukan band, pata nahi dawa hai ya nahi | QR se dukan ka status, dawa maang, jawab notification |
| **Admin (platform owner)** | Sabhi dukaanon ka subscription aur support | Admin panel, payments, tickets, city ON/OFF |

**Pilot par kharcha lagbhag zero hai:** Firebase Spark, Cloudflare Pages/Workers, GitHub, Google Sheets, Apps Script.

---

## Key features

<details open>
<summary><b>Dukandaar app (shop)</b></summary>

- Registration, time aur holiday setup (F01, F02, F04)
- Login: mobile + password, naya phone malik ki manzoori se (L01, L02)
- Khuli/band status, 15 minute ka alert, customer ka "ruko" request (F10 to F14)
- Dawa master, batch-wise stock, stock in/out/adjust, low stock (F15 to F25)
- Expiry alerts, FEFO, expired list, claim report, dead stock (F26 to F31)
- Billing: 3 steps, voice input, GST auto, discount, cancel with reason, print, PDF share (F32 to F42)
- Udhaar: account, limit, payment, reminders (F43 to F48)
- Morning request list, reply with voice note (F57 to F59)
- Reports: daily sales, cash closing, P&L, top medicines, GST/HSN, export (F68 to F75)
- Backup, offline mode, roles (F79 to F83)

</details>

<details>
<summary><b>Customer page (QR)</b></summary>

- Dukan ka profile: photo, owner ka naam, address, map, timings, status (F62)
- Dawa maang with search, voice, WhatsApp consent (F56)
- Nearby open shops (F61, F78)
- Chat support with emergency guard (108/112)
- Legal pages: Privacy, Terms, Refund, Grievance, Cookies

</details>

<details>
<summary><b>Admin panel (platform)</b></summary>

- Shops list, edit, access log with reason (F84)
- Subscription, payments (manual UPI ID confirmation) (F85)
- City online/offline control
- Support tickets with 24h / 72h SLA
- Rights requests (access, correction, erasure), audit logs

</details>

---

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    C[Customer PWA<br/>QR page, no login]
    S[Shop PWA<br/>dukandaar app]
    A[Admin panel<br/>platform owner]
  end

  subgraph Firebase
    AUTH[Auth<br/>email/password]
    FS[(Firestore<br/>main data + Rules)]
  end

  subgraph Cloudflare
    W[Worker API<br/>WhatsApp, cron, SLA, rights]
    P[Pages<br/>static hosting]
  end

  SHEET[(Google Sheet<br/>reports, master list)]
  WA[WhatsApp Cloud API]

  C --> FS
  S --> AUTH
  S --> FS
  A --> FS
  S --> W
  A --> W
  W --> FS
  W --> WA
  W --> SHEET
  P -. serves .-> C
  P -. serves .-> S
  P -. serves .-> A
```

**Main idea:** Clients Firebase se seedhe baat karte hain (Rules se surakshit). Jo kaam chabi maangta hai (WhatsApp, Sheets, cron), wo Cloudflare Worker karta hai.

---

## Repository structure

```text
medstore-app/
├─ apps/
│  ├─ customer/            Customer QR page (no login)
│  ├─ shop/                Dukandaar PWA (billing, stock, udhaar, reports)
│  └─ admin/               Super admin panel
├─ packages/
│  ├─ shared/              Zod schemas, bill maths, FEFO, status logic, i18n text, theme
│  └─ legal/               Policies (versioned), cookie text, grievance block
├─ workers/
│  └─ api/                 Cloudflare Worker (WhatsApp, cron, support SLA, rights, payments)
├─ firebase/
│  ├─ firestore.rules      Security rules
│  ├─ firestore.indexes.json
│  └─ emulator-tests/      Rules tests (Firebase Emulator)
├─ guide/                  Step-by-step user guides (markdown -> PDF)
├─ design/                 Stitch screenshots and screen-map.md
├─ docs/                   PRD, TRD (PDF), and project landing page (index.html)
├─ scripts/
│  └─ apps-script/         Google Sheets Apps Script (Code.gs)
├─ SCR/                    Build workflow gates (G0 to G10)
├─ assets/                 Images, banner
├─ .github/workflows/
│  └─ deploy.yml           CI: test, build, deploy
├─ .env.example            Variable names only (no secrets)
├─ pnpm-workspace.yaml
├─ package.json
└─ README.md
```

| Folder | Kaam | Kisko chahiye |
|---|---|---|
| `apps/shop` | Dukandaar ka poora kaam | Malik, staff |
| `apps/customer` | QR se khulne wala page | Customer |
| `apps/admin` | Platform control | Super admin (aap) |
| `packages/shared` | Sab apps ka common logic | Developers |
| `packages/legal` | Privacy, Terms, Refund text | Compliance |
| `workers/api` | Server-side kaam (Cloudflare) | Developers |
| `firebase/` | Database rules aur tests | Developers |
| `scripts/apps-script` | Google Sheets sync | Developers |
| `guide/` | User guide source | Support team |

---

## How it works

**1. Customer ne QR scan kiya**
- Customer page dukan ka data `publicShops` se padhta hai (bina login).
- Status "khuli" ya "band" dikhta hai, aur nearby dukanein.

**2. Customer ne dawa maangi**
- Request `shops/{shopId}/requests` me jaati hai, status `new`.
- Rules check karte hain ki phone sahi format me ho aur status sirf `new` ho.

**3. Dukandaar ne subah jawab diya**
- Malik/staff "hai / nahi hai / kal aayegi" dabata hai.
- Customer ko notification (web push, ya WhatsApp agar consent ho).

**4. Bill banaya**
- Dawa search, quantity, GST aur discount apne-aap.
- FEFO ke hisaab se batch kategori (sabse paas ki expiry pehle).
- Bill `active` save hota hai, stock kam hota hai, Sheet me line jaati hai.

**5. Udhaar**
- Udhaar hone par WhatsApp message (sirf consent wale customer ko).
- Din 3 par reminder, din 7 par dukandaar ke liye "call" task.

**6. Support**
- Chat icon se FAQ bot. Jawab na mile to ticket. 24 ghante me jawab, adhiktam 72 ghante.
- Emergency shabd (saans, behosh, khoon) mile to turant 108/112.

---

## Tech stack

| Layer | Tool | Notes |
|---|---|---|
| Language | TypeScript | Sab jagah |
| UI | React 18 + Vite | PWA with `vite-plugin-pwa` |
| Styling | Tailwind CSS | Rounded, premium UI |
| Icons | Phosphor Icons | Free |
| Fonts | Plus Jakarta Sans, Hind | Google Fonts |
| Forms and validation | React Hook Form, Zod | |
| Offline storage | Dexie (IndexedDB) | Offline bills and stock |
| Auth and DB | Firebase Auth, Firestore | Spark plan |
| Server logic | Cloudflare Workers | Free tier |
| Hosting | Cloudflare Pages | Auto deploy from `main` |
| Reports | Google Sheets + Apps Script | Free |
| Tests | Vitest, Firebase Emulator | |
| CI/CD | GitHub Actions | `deploy.yml` |
| Package manager | pnpm (workspaces) | |

---

## Getting started

### Prerequisites

- Node.js **20** ya usse upar
- pnpm **9**: `npm i -g pnpm@9`
- Git
- Firebase project (TRD ke section 14 ke hisaab se)
- Cloudflare account (Wrangler ke liye)

### Install

```bash
git clone https://github.com/<your-org>/medstore-app.git
cd medstore-app
cp .env.example apps/shop/.env.local
cp .env.example apps/customer/.env.local
cp .env.example apps/admin/.env.local
pnpm install
```

### Run locally

```bash
pnpm --filter "./apps/shop" dev       # Dukandaar app: http://localhost:5173
pnpm --filter "./apps/customer" dev   # Customer page: http://localhost:5174
pnpm --filter "./apps/admin" dev      # Admin panel:   http://localhost:5175
```

### Firebase emulator (local rules testing)

```bash
pnpm firebase:emulators   # Firestore aur Auth local par
pnpm test:rules           # Rules tests emulator ke against
```

### Worker local run

```bash
cd workers/api
pnpm wrangler dev
```

---

## Environment variables

Sirf naam yahan hain. Asli values `.env.local` me rakhein, jo Git me commit **nahi** hoti.

| Variable | Kahan | Kaam |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Frontend | Firebase web config |
| `VITE_FIREBASE_AUTH_DOMAIN` | Frontend | Firebase web config |
| `VITE_FIREBASE_PROJECT_ID` | Frontend | Firebase web config |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Frontend | Push notifications |
| `VITE_FIREBASE_APP_ID` | Frontend | Firebase web config |
| `VITE_RECAPTCHA_SITE_KEY` | Frontend | App Check (reCAPTCHA v3) |
| `VITE_FCM_VAPID_KEY` | Frontend | Web push |
| `VITE_WORKER_URL` | Frontend | Cloudflare Worker ka URL |

**Worker secrets** (GitHub par nahi, `wrangler secret put` se): `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `SHEETS_SECRET`, `FIREBASE_SA_JSON`, `ADMIN_UID`.

---

## Scripts

| Command | Kaam |
|---|---|
| `pnpm install` | Dependencies install |
| `pnpm -r run build` | Sab packages build |
| `pnpm -r run test` | Unit tests |
| `pnpm -r run typecheck` | TypeScript check |
| `pnpm test:rules` | Firestore rules (emulator) |
| `pnpm guide:pdf` | Guide PDF banana |

---

## Testing

| Type | Tool | Kya check hota hai |
|---|---|---|
| Unit | Vitest | Bill maths, FEFO, status, phone, emergency filter |
| Rules | Firebase Emulator | Kaun kya padh/likh sakta hai |
| E2E (baad me) | Playwright | Login, bill, QR request, chatbot |
| Manual | Pilot | Asli dukandaar ke saath |
| Compliance | Checklist | Privacy, consent, cookies, grievance, age, security |

Release se pehle compliance checklist (TRD section 13.2) poora hona zaroori hai.

---

## Deployment

Deploy GitHub Actions (`.github/workflows/deploy.yml`) se hota hai.

| Job | Kab chalta hai | Kya karta hai |
|---|---|---|
| `test` | Har push aur PR | Typecheck aur unit tests |
| `deploy-web` | `main` par | shop, customer, admin build, Cloudflare Pages par deploy |
| `deploy-worker` | `main` par | `workers/api` Cloudflare par deploy |
| `deploy-firestore-rules` | Manual (`deploy_rules` = true) | Firestore rules aur indexes deploy |

**Cloudflare Pages projects (pehle se banayein):** `medstore-shop`, `medstore-customer`, `medstore-admin`.

**GitHub Secrets:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, saare `VITE_*`, aur rules ke liye `FIREBASE_PROJECT_ID`, `FIREBASE_SA_JSON`.

---

## Data model (summary)

Har dukan ka data `shops/{shopId}` ke neeche rehta hai. Pura schema TRD me hai.

| Collection | Kaam | Delete? |
|---|---|---|
| `publicShops` | Customer page ka data (non-sensitive) | Update only |
| `shops/{id}/medicines`, `batches`, `stockMoves` | Dawa aur stock | Nahi (stockMoves) |
| `shops/{id}/bills` | Bill | Nahi (sirf status cancel) |
| `shops/{id}/customers`, `ledger` | Udhaar | Nahi (ledger) |
| `shops/{id}/requests` | Customer ki maang | Nahi |
| `shops/{id}/consentLog`, `auditLog` | Sahmati aur badlav ka record | Nahi |
| `supportTickets`, `chatSessions` | Support | Retention ke baad |
| `rightsRequests`, `grievances` | Data rights aur shikayat | Nahi |
| `admins`, `payments`, `adminAccessLog` | Platform | Nahi |

---

## Security

- **Rules first:** Firestore Rules se har dukan sirf apna data dekh sake.
- **No secrets in Git:** `.env`, service account JSON, `*.key` `.gitignore` me hain.
- **Hash passwords:** Firebase Auth handle karta hai.
- **Device approval:** naya phone malik ki manzoori ke bina login nahi.
- **Audit log:** har sensitive badlav aur admin ki pahunch record hoti hai.
- **App Check:** bots aur spam se bachav (reCAPTCHA v3).
- **Koi "100% safe" ka vaada nahi.** Security ek lagatar kaam hai.

**Agar koi secret galti se commit ho jaye:** turant key rotate karein, phir history se hatayein.

---

## Compliance

Ye project **Digital Personal Data Protection Act, 2023** aur **DPDP Rules, 2025** ke hisaab se bana hai.

| Requirement | Kaise poora hota hai |
|---|---|
| Privacy Policy | `packages/legal`, footer aur signup par |
| Consent (pre-tick nahi) | Sab checkboxes default unchecked, `consentLog` me record |
| Grievance Officer | Footer me naam, email, phone |
| Cookie banner | Accept, Reject, Choose |
| Terms & Conditions | Signup par accept, version ke saath |
| Online store niyam | Refund policy, GST, price saaf |
| Bachhe (under 18) | Age check, guardian consent, WhatsApp block |
| Data security | HTTPS, rules, audit log, backup |

> Policies ke drafts legal advice nahi hain. Launch se pehle lawyer ya CA se review karwayein.

**Timeline:** pura compliance **13 May 2027** tak (kuch sources 14 May batate hain, lawyer se confirm karein).

---

## Documentation

| Document | Path |
|---|---|
| Product Requirements (PRD) | [`docs/PRD_medstore_app_v2.pdf`](docs/PRD_medstore_app_v2.pdf) |
| Technical Requirements (TRD) | [`docs/TRD_medstore_app_v2.pdf`](docs/TRD_medstore_app_v2.pdf) |
| Build workflow (gates) | [`SCR/workflow_medstore.md`](SCR/workflow_medstore.md) |
| Screen map | [`design/screen-map.md`](design/screen-map.md) |
| Shop user guide | [`guide/shop.md`](guide/shop.md) |
| Customer user guide | [`guide/customer.md`](guide/customer.md) |
| Project landing page | [`docs/index.html`](docs/index.html) |

---

## Roadmap

- **Phase 1 (pilot, 4 hafte):** Shop app, customer QR page, billing, stock, expiry, udhaar, support basics, legal pages.
- **Phase 2:** Reports, reminders (WhatsApp), refill, pre-order, admin tickets, offline polish.
- **Phase 3:** Batch stock (pending approval), auto-pay, R2 photos, Sheets API, wider city rollout.

---

## Contributing

1. Branch naming: `feature/<short-name>`, `fix/<short-name>`, `docs/<short-name>`.
2. Commit messages: `feat:`, `fix:`, `docs:`, `chore:` ke saath.
3. PR se pehle `pnpm -r run test` aur `pnpm -r run typecheck` pass hone chahiye.
4. Rules badalne par `pnpm test:rules` zaroor chalayein.
5. Legal text badalne par `packages/legal` me version badhayein.

---

## License

Proprietary. Sabhi rights reserved. [Owner name] | [Year]

---

<p align="center">
  <sub>Built for small pharmacies in India. Made with care, kept free-first.</sub>
</p>
