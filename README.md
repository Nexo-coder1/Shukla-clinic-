::: {align="center"}
# 🏥 SOKLA CLINIC

### Clinic + Medical Store Management System

**A connected healthcare operations platform**

![Project](https://img.shields.io/badge/Project-Sokla%20Clinic-1579E6?style=for-the-badge)
![UI](https://img.shields.io/badge/UI-Glacier%20Blue-5BAFF9?style=for-the-badge)
![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-0D3E7C?style=for-the-badge)
![Backend](https://img.shields.io/badge/Backend-Supabase-0A1F44?style=for-the-badge)

**Clinic:** Sokla Clinic · **Doctor:** Dr. Ravi Sukla\
**Location:** Sahpau, In Front of Hathras Block, Uttar Pradesh, India
:::

------------------------------------------------------------------------

## ✨ Project at a Glance

Sokla Clinic is planned as one integrated web application connecting
patients, the doctor, reception staff, the medical store, and clinic
ownership through a shared backend.

> **Core principle:** One website · One connected backend · Separate
> secure workspaces.

## 🧭 System Architecture

``` mermaid
flowchart TB
    WEB["🌐 Sokla Clinic Website"]
    WEB --> PAT["👤 Patient Portal"]
    WEB --> DOC["🩺 Doctor Workspace"]
    WEB --> REC["🧑‍💼 Reception / Staff"]
    WEB --> MED["💊 Medical Store"]
    WEB --> OWN["🛡️ Owner / Admin"]

    PAT --> AUTH["🔐 Authentication & Role Permissions"]
    DOC --> AUTH
    REC --> AUTH
    MED --> AUTH
    OWN --> AUTH

    AUTH --> API["Application Services"]
    API --> DB[("🗄️ Supabase PostgreSQL")]
    API <--> RT["⚡ Supabase Realtime"]
    API --> STORE["🔒 Supabase Storage"]

    RT -. live updates .-> PAT
    RT -. live updates .-> DOC
    RT -. live updates .-> REC
    RT -. live updates .-> MED
    RT -. live updates .-> OWN
```

## 👥 Application Workspaces

  -----------------------------------------------------------------------
  Workspace                           Main responsibilities
  ----------------------------------- -----------------------------------
  Public Website                      Clinic information, booking, doctor
                                      status, live queue

  Patient Portal                      Own appointments, token,
                                      prescriptions and bills

  Doctor Panel                        Patient history, consultation,
                                      prescriptions, follow-ups

  Reception Panel                     Registration, online bookings,
                                      walk-ins and queue

  Medical Panel                       Prescription inbox, medicines,
                                      billing, stock and Udhaar

  Owner Panel                         Staff, permissions, settings,
                                      reports and audit logs
  -----------------------------------------------------------------------

### Role-based access

``` mermaid
flowchart TD
    LOGIN["Secure Login"] --> CHECK{"Authenticated role?"}
    CHECK -->|Doctor| D["Doctor Workspace"]
    CHECK -->|Reception Staff| R["Reception Workspace"]
    CHECK -->|Medical Staff| M["Medical Workspace"]
    CHECK -->|Owner| O["Owner Dashboard"]
    CHECK -->|Patient| P["Patient Portal"]
    CHECK -->|No valid role| DENY["Access denied"]
```

Internal workspaces must not be exposed in public navigation. A discreet
`/staff-access` route may be used for staff discovery, but security must
be enforced by authentication, backend authorization and database Row
Level Security (RLS). A hidden URL is **not** a security boundary.

## 🔄 Core Clinic Workflow

``` mermaid
flowchart TD
    A["Patient visits website or clinic"] --> B{"How does patient arrive?"}
    B -->|Online| C["Book available appointment slot"]
    B -->|Walk-in| D["Reception creates walk-in token"]
    C --> E["Shared live queue"]
    D --> E
    E --> F["Doctor availability and queue update"]
    F --> G["Doctor calls patient"]
    G --> H["Consultation and patient history"]
    H --> I["Doctor creates prescription"]
    I --> J["Doctor finalizes and sends"]
    J --> K["Medical Store receives prescription live"]
    K --> L["Staff checks medicine availability"]
    L --> M["Prepare bill and medicines"]
    M --> N["Payment / Partial Payment / Udhaar"]
    N --> O["Receipt and patient record updated"]
```

## 🩺 Doctor → Medical Store: Live Prescription Transfer

``` mermaid
sequenceDiagram
    participant P as Patient
    participant D as Doctor Panel
    participant S as Shared Backend
    participant M as Medical Panel

    D->>S: Save and finalize prescription
    D->>S: Send prescription to Medical
    S-->>M: Real-time new prescription event
    M->>M: Display patient and medicine list
    M->>S: Update preparation status
    alt Medicine unavailable
        M->>S: Request doctor review
        S-->>D: Notify doctor
        D->>S: Approve or revise prescription
        S-->>M: Updated approved prescription
    else Medicines available
        M->>M: Prepare medicines
    end
    M->>S: Save bill and payment
    S-->>D: Updated prescription / dispensing status
```

**Prescription status lifecycle**

`Draft → Sent to Medical → Preparing → Ready → Dispensed`

Additional states: `Partially Available`, `Waiting for Doctor Approval`,
`Partially Dispensed`, `Cancelled`.

Medical staff must not independently substitute prescribed medicines.
Any change requires doctor approval and an audit trail.

## ⏱️ Appointment, Doctor Status & Live Queue

``` mermaid
flowchart TD
    A["Owner configures clinic schedule"] --> B["Available date and time slots"]
    B --> C["Patient books online"]
    C --> D["Booking capacity checked"]
    D -->|Available| E["Booking confirmed"]
    D -->|Full| F["Show unavailable slot"]
    E --> G["Patient checks in"]
    W["Walk-in patient"] --> H["Reception creates token"]
    G --> I["Shared queue"]
    H --> I
    I --> J["Current token + patients ahead"]
    J --> K["Estimate waiting time"]
    K --> L["Include consultation pace and doctor breaks"]
    L --> N["Update live patient view"]
    N --> I
```

The queue combines online appointments and walk-ins under the configured
clinic policy. Appointment time is a time window; token position is the
live queue order. Waiting-time estimates are informational, not
guaranteed consultation times.

Doctor availability states include:

-   Available
-   In Consultation
-   On Break / Lunch Break
-   Temporarily Unavailable
-   Clinic Closed

The doctor or authorized staff can update break duration and expected
return time. Changes should appear on the public live-status page in
real time.

## 💊 Medical Billing & Udhaar

``` mermaid
flowchart TD
    A["Create bill"] --> B["Add medicines and quantities"]
    B --> C["Calculate item totals"]
    C --> D["Confirm final bill amount"]
    D --> E{"Payment received"}
    E -->|Full payment| F["Paid"]
    E -->|Partial payment| G["Partially Paid"]
    E -->|No payment / credit| H["Unpaid / Udhaar"]
    G --> I["Outstanding balance"]
    H --> I
    I --> J["Customer Udhaar Ledger"]
    J --> K["Receive later payment"]
    K --> L["Append payment transaction"]
    L --> M["Recalculate outstanding balance"]
    M --> N["Payment history preserved"]
```

Example:

    Bill total          Paid now   Remaining Status
  ------------ ----------------- ----------- ----------------
          ₹500              ₹250        ₹250 Partially Paid
          ₹500   ₹350 cumulative        ₹150 Partially Paid
          ₹500   ₹500 cumulative          ₹0 Paid

Every payment must be stored as a separate transaction. Do not erase or
overwrite earlier payment history.

**Customer actions:** Call opens the device dialer. WhatsApp opens an
editable pre-filled reminder; staff manually presses Send. No automatic
WhatsApp API messaging is included in the initial scope.

## 🎨 Glacier Blue Design System

  Token          Hex         Intended use
  -------------- ----------- -------------------------
  Deep Navy      `#0A1F44`   Dark theme background
  Navy Blue      `#0D3E7C`   Secondary dark surfaces
  Glacier Blue   `#1579E6`   Primary brand/action
  Sky Blue       `#5BAFF9`   Secondary accents
  Ice Blue       `#B9DEFF`   Soft highlights
  Ice White      `#EAF6FF`   Light surfaces

Design direction:

-   Premium, calm healthcare interface
-   Rounded rectangle cards and controls
-   Custom circular dial navigation inspired by the supplied video
    reference
-   Smooth, purposeful transitions
-   Responsive mobile and desktop layouts
-   Light and dark themes with accessible contrast
-   Text-based and keyboard-accessible navigation fallback

## 🧱 Planned Technical Stack

``` mermaid
flowchart LR
    UI["React + TypeScript + Vite"] --> ROUTER["React Router"]
    UI --> QUERY["TanStack Query"]
    UI --> VALID["Zod Validation"]
    ROUTER --> SB["Supabase"]
    QUERY --> SB
    SB --> AUTH["Authentication"]
    SB --> PG[("PostgreSQL")]
    SB --> REAL["Realtime"]
    SB --> FILES["Storage"]
    PG --> RLS["Row Level Security"]
```

  Layer          Planned technology
  -------------- --------------------------------------
  Frontend       React, TypeScript, Vite
  Styling        Tailwind CSS
  Routing        React Router
  Server state   TanStack Query
  Validation     Zod
  Backend        Supabase
  Database       PostgreSQL
  Live updates   Supabase Realtime
  File storage   Supabase Storage
  Security       Auth, RLS, server-side authorization
  Hosting        GitHub Pages for frontend

## 🗂️ Suggested Repository Structure

``` text
sokla-clinic/
│
├── .github/
│   └── workflows/
│       └── deploy.yml
│
├── public/
│   ├── favicon.svg
│   ├── logo.svg
│   └── assets/
│
├── src/
│   ├── app/
│   │   ├── router/
│   │   ├── providers/
│   │   └── layouts/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── navigation/
│   │   ├── dial-menu/
│   │   └── forms/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── patients/
│   │   ├── appointments/
│   │   ├── queue/
│   │   ├── doctor/
│   │   ├── prescriptions/
│   │   ├── medical/
│   │   ├── billing/
│   │   ├── udhaar/
│   │   ├── inventory/
│   │   ├── reports/
│   │   └── settings/
│   │
│   ├── services/
│   │   ├── supabase/
│   │   ├── realtime/
│   │   └── printing/
│   │
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   ├── styles/
│   └── main.tsx
│
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── seed/
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

This is the target structure. The coding agent must inspect the existing
repository first and preserve existing useful files. Do not blindly
replace a working project with this illustrative tree.

## 🗃️ Main Data Domains

-   Users, profiles, roles and permissions
-   Patients, visits, medical history and follow-ups
-   Appointment slots, bookings, tokens and queue events
-   Doctor availability and break schedules
-   Prescriptions, prescription items and revisions
-   Medicines, batches and stock movements
-   Bills, bill items and payment transactions
-   Customer ledgers and outstanding balances
-   Notifications, clinic settings and audit logs

Use foreign keys, constraints, indexes and transactional operations.
Derived balances should be calculated from ledger transactions rather
than independently edited.

## 🚀 GitHub Actions Deployment

The planned workflow is located at:

`.github/workflows/deploy.yml`

``` mermaid
flowchart TD
    A["Push to main branch"] --> B["GitHub Actions starts"]
    B --> C["Checkout repository"]
    C --> D["Install Node dependencies"]
    D --> E["Run production build"]
    E --> F{"Build successful?"}
    F -->|No| G["Review logs and fix errors"]
    F -->|Yes| H["Upload Pages artifact"]
    H --> I["Deploy to GitHub Pages"]
    I --> J["Verify deployed website"]
```

Required GitHub repository secrets:

-   `VITE_SUPABASE_URL`
-   `VITE_SUPABASE_ANON_KEY` (or the current Supabase publishable key
    used by the project)

Never expose the Supabase service-role key in browser code or any
`VITE_` variable. GitHub Pages hosts the frontend only; Supabase
provides backend services.

## 🔧 Local Setup

Requirements: Node.js 20+, npm, Git, and a configured Supabase project.

``` bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd YOUR_PROJECT_FOLDER
npm install
```

Create `.env.local`:

``` env
VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Run locally:

``` bash
npm run dev
```

Create production build:

``` bash
npm run build
```

Do not commit `.env.local` or private credentials.

## ✅ Delivery & Verification Checklist

-   [ ] Public clinic website
-   [ ] Secure role-based login
-   [ ] Patient portal with patient-only data access
-   [ ] Online appointments and walk-in tokens
-   [ ] Live queue and doctor availability
-   [ ] Doctor consultation and prescription
-   [ ] Real-time Medical Store prescription inbox
-   [ ] Medicine master and inventory
-   [ ] Billing and thermal receipt layout
-   [ ] Full and partial payments
-   [ ] Customer-wise Udhaar ledger
-   [ ] Manual call and WhatsApp actions
-   [ ] Voice input with human confirmation
-   [ ] In-browser camera capture where required
-   [ ] Owner dashboard and reports
-   [ ] RLS and authorization tests
-   [ ] Backup and restore plan
-   [ ] GitHub Actions deployment verified
-   [ ] Actual printer compatibility tested

Only mark a feature complete after implementation and testing. Clearly
document anything that still needs external credentials, clinic-specific
details, or physical hardware verification.

## 🚫 Initial Scope Exclusions

-   Native Android and iOS applications
-   Automatic WhatsApp API messaging
-   Expense tracking
-   Supplier / purchase ledger
-   Advanced paid AI integration
-   Unverified automatic handwriting medicine recognition

------------------------------------------------------------------------

::: {align="center"}
**SOKLA CLINIC**\
*Connected care. Smarter clinic operations.*

Built around the workflow of **Sokla Clinic · Dr. Ravi Sukla · Sahpau,
Hathras, Uttar Pradesh, India**
:::
