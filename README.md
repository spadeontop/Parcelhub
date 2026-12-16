# ParcelHub

**ParcelHub** is a full-stack parcel proxy, drop-off, and pickup hub management system built for receiving online orders on behalf of customers — supporting both **Cash-on-Delivery (COD)** and **Already Paid / Advanced Online Payment (AOP)** parcels.

In plain terms: when you order something online (whether paid upfront online or Cash-on-Delivery) and aren't home to receive it, you register the parcel in **ParcelHub**. For COD orders, you deposit the cash at the hub counter ahead of time so staff can pay the courier driver when the package arrives; for Already Paid (AOP) orders, no COD cash deposit is needed. Once your package arrives at the hub, staff log a proof photo and you pick it up whenever it's convenient using a secure QR claim pass.

---

## App Preview

| How It Works (Onboarding) | Receipt & Order Walkthrough | 4-Digit MPIN Unlock |
| :---: | :---: | :---: |
| ![Onboarding Walkthrough](./docs/assets/onboarding-walkthrough.gif) | ![Receipt & Order Walkthrough](./docs/assets/order-walkthrough.gif) | ![MPIN Unlock](./docs/assets/mpin-unlock.gif) |

---

## How ParcelHub Works

ParcelHub connects three types of users around one shared source of truth:

- **Customers (`apps/customer-mobile`)** — Register incoming parcels (optionally uploading an order screenshot for AI OCR verification), view payment breakdowns, track parcel status in real time, and trigger a timed QR claim pass + 4-digit MPIN when picking up their package.
- **Counter Staff (`apps/staff-mobile`)** — Accept customer cash deposits and calculate change, log courier payouts when drivers arrive, snap proof-of-delivery photos, scan customer QR passes, and release parcels.
- **Admins (`backend` web portal)** — Manage staff accounts, inspect order histories and audit trails, moderate/blacklist abusive accounts, and toggle runtime features like AI OCR verification.

### Parcel Lifecycle

Every parcel moves through a strict, server-enforced lifecycle so money and packages are always accounted for:

```mermaid
flowchart LR
    A["1. Pending Initialization<br/>(Customer uploads order)"] --> B["2. Payment Required<br/>(COD deposit / counter check)"]
    B --> C["3. Awaiting Parcel<br/>(Order active, awaiting courier)"]
    C --> D["4. Ready to Claim<br/>(Received + proof photo)"]
    D --> E["5. Claimed<br/>(QR pass verified & released)"]

    A -.-> X["Cancelled / Refunded"]
    B -.-> X
    C -.-> X
```

1. **Pending Initialization** — Customer creates a draft order (COD or Already Paid / AOP) and uploads an order screenshot.
2. **Payment Required** — Order details are confirmed; for COD orders, the customer deposits the cash amount at the hub counter (Already Paid / AOP orders require no COD deposit).
3. **Awaiting Parcel** — Order is activated and the hub waits for the courier driver to deliver the package.
4. **Ready to Claim** — Staff receives the parcel (paying the courier if COD), attaches a proof photo of the arrived package, and notifies the customer.
5. **Claimed** — Customer activates a timed claim pass at the counter, staff verifies the QR/ticket code, and the parcel is handed over.

---

## System Architecture

All business rules, cash calculations, and state transitions are enforced by the **Next.js Backend API**. Clients receive live updates via **Supabase Realtime** (WebSockets) and push notifications via **Firebase Cloud Messaging (FCM)**.

```mermaid
flowchart TD
    subgraph Clients["Client Applications"]
        C["Customer Mobile App<br/>(Expo / React Native)"]
        S["Staff Mobile App<br/>(Expo / React Native)"]
        A["Admin Web Portal<br/>(Next.js)"]
    end

    subgraph Core["Backend & Data"]
        API["Next.js API Server<br/>(/api/v1/customer, /staff, /admin)"]
        DB[("PostgreSQL Database<br/>(PGlite locally / Supabase in prod)")]
    end

    subgraph Services["Optional Integrations"]
        RT["Supabase Realtime<br/>(Live order updates)"]
        AI["OpenRouter AI OCR<br/>(Screenshot verification)"]
        MAIL["Email / SMTP<br/>(OTP & notifications)"]
        FCM["Firebase Cloud Messaging<br/>(Push notifications)"]
    end

    C <-->|"REST API (JWT)"| API
    S <-->|"REST API (JWT)"| API
    A <-->|"Web / REST API"| API

    API <-->|"Drizzle ORM"| DB
    DB -.->|"Live events"| RT
    RT -.-> C
    RT -.-> S

    API -.-> AI
    API -.-> MAIL
    API -.-> FCM
```

---

## Repository Structure

```text
Parcelhub/
├── backend/                 # Next.js App Router API, Admin Web Portal & Drizzle DB layer
│   ├── app/                 # API route handlers (/api/v1/*) & Admin pages
│   ├── db/                  # Drizzle schema, SQL migrations, seed & reset scripts
│   └── scripts/             # Utility & automated test scripts
├── apps/
│   ├── customer-mobile/     # Expo / React Native app for customers
│   └── staff-mobile/        # Expo / React Native app for hub counter staff
└── packages/
    └── contracts/           # Shared TypeScript types & API contracts (@parcelhub/contracts)
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend & Admin Web** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| **Database & ORM** | PostgreSQL, Drizzle ORM, PGlite (embedded local Postgres), Supabase (production) |
| **Mobile Apps** | React Native, Expo (Expo Router), NativeWind, TanStack Query |
| **Auth & Security** | JWT (`jose`), bcrypt, 4-digit MPIN, HMAC-SHA256 blacklist hashing |
| **Integrations** | Supabase Realtime, OpenRouter (AI OCR), Firebase Admin / FCM, Nodemailer / Resend / Brevo |

---

## Getting Started (Local Setup)

### Prerequisites

- **Node.js** `20+` and **npm**
- **Expo Go** on a physical phone, or an **Android Emulator** / **iOS Simulator** (for running the mobile apps)
- *No Docker or local PostgreSQL installation is required* — the backend runs an embedded **PGlite** database locally by default.

### 1. Clone the Repository

```bash
git clone https://github.com/spadeontop/Parcelhub.git
cd Parcelhub
```

### 2. Set Up & Run the Backend

```bash
cd backend
npm install
```

Create a `backend/.env` file. Only `JWT_SECRET` is required to get started locally; all other integrations are optional and disabled by default:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `JWT_SECRET` | Yes | Random 32+ character string used to sign auth tokens. |
| `DATABASE_URL` | No | Leave unset to use local embedded PGlite (`backend/pgdata`). Set to a Postgres/Supabase URI for a remote DB. |
| `CLIENT_RETRIEVE_TIMER` | No | Claim pass countdown duration in minutes (default: `5`). |
| `AI_VERIFICATION` | No | Set to `true` to require AI OCR screenshot verification (`OPENROUTER_API_KEY` & `OPENROUTER_MODEL` also needed). |
| `EMAIL_ENABLED` | No | Set to `true` to send emails via `EMAIL_PROVIDER` (`smtp`, `resend`, or `brevo`) and corresponding credentials. |
| `FCM_ENABLED` | No | Set to `true` to enable Firebase push notifications (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`). |

Run database migrations, seed default accounts, and start the dev server:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

The backend API and Admin Web Portal will be available at `http://localhost:3000`.

> **Tip:** To wipe and re-seed your local database at any time, run `npm run db:reset` inside `backend/`.

### 3. Run the Customer Mobile App

In a new terminal:

```bash
cd apps/customer-mobile
npm install
```

Create `apps/customer-mobile/.env` pointing to your local backend (use your machine's LAN IP if testing on a physical phone):

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
# Optional: enable Supabase Realtime updates
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Start Expo:

```bash
npm start
```

Press `a` for Android, `i` for iOS, `w` for web, or scan the QR code with Expo Go.

### 4. Run the Staff Mobile App

In another terminal:

```bash
cd apps/staff-mobile
npm install
```

Create `apps/staff-mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

Start Expo:

```bash
npm start
```

---

## Further Documentation

- **[System Architecture](./ARCHITECTURE_README.md)** — Detailed architecture diagrams, RLS policies, and subsystem responsibilities.
- **[Database Schema & Commands](./backend/db/README.md)** — Full table reference, indexes, and Drizzle migration workflow.
- **[Backend Deployment Guide](./backend/DEPLOYMENT.md)** — Deploying to Vercel with Supabase PostgreSQL (Transaction Pooler setup).
- **[API Routes Reference](./API_ROUTES_CLEAN.md)** — Complete endpoint map across Customer, Staff, Admin, and Notification routes.
- **[Account Deletion Policy](./backend/docs/ACCOUNT_DELETION.md)** — Soft-deletion, anonymization, and blacklist hash retention rules.
