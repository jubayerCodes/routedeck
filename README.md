# RouteDeck — Logistics & Delivery Route Dispatch Console

**Live Preview:** [https://routedeck.vercel.app](https://routedeck.vercel.app)

A single-page last-mile delivery dispatch and driver route execution console built with **React 19**, **TypeScript**, **Material UI (MUI)**, **Redux Toolkit**, **Firebase Authentication**, and **DummyJSON**.

---

## Demo Credentials

Click the **Fill Admin / Fill Driver 1 / Fill Driver 2** chips directly on `/login`, or sign in manually with:

| Role | Email | Password | Home Route |
|---|---|---|---|
| **Admin (Dispatch Manager)** | `admin@dispatch.demo` | `Demo@123` | `/admin` |
| **Normal User (Driver 1)** | `driver@dispatch.demo` | `Demo@123` | `/workspace` |
| **Normal User (Driver 2)** | `driver2@dispatch.demo` | `Demo@123` | `/workspace` |

> **Self Sign-Up (Dynamic Drivers):** Toggle **Create account** on `/login` to register a new Firebase Email/Password user. New accounts are stored in the persisted `users` registry with role `'user'` (driver) and appear immediately in the Admin's driver selector and row assignment menu.

---

## Key Features

### 1. Authentication, RBAC & Route Guards (`/login`)
- **Firebase Email/Password Authentication** with inline field validation, password visibility toggle, loading states, and friendly error alerts.
- **Role-Checked Return-to-Origin Redirects:** Visiting a protected URL while signed out (e.g. `/workspace`) redirects to `/login?redirect=%2Fworkspace` and sends the user back to their intended route after login if their role permits it (or safely to their own home route if unauthorized).
- **Strict URL Guards & 404 Handling:** Unauthenticated access redirects to `/login`; Normal Users visiting `/admin` redirect immediately to `/workspace`; Admins visiting `/workspace` redirect to `/admin`; unknown paths (e.g. `/settings`) render a role-aware **404 · Route Not Found** screen.

### 2. Dispatch Manager Console (`/admin`)
- **Split-Screen Drag-and-Drop Dispatch Board:** Drag parcels between the **Unassigned Shipments Pool** and any driver's **Active Driver Queue** (`@dnd-kit`), with midpoint-aware drop placement, within-queue reordering, live stop/COD counters, and real-time **remaining deliveries badges** per driver.
- **High-Density Master Shipment Table:** 11-column MUI `Table` (`tableLayout: 'fixed'`) fitting cleanly across desktop viewports without horizontal scrollbars, uniform `52px` single-line rows, `noWrap` ellipsis truncation with `Tooltip`s, and whole-table horizontal scrolling on narrow viewports.
- **Search, Multi-Filter & Paginated Query Layer:** Instant search (Tracking ID or Recipient) + combinable `Status`, `Priority`, and `City` filters backed by a paginated Redux selector (`selectPaginatedShipments`) that hydrates only the active page's rows.
- **Manifest Modal & Floating Cascading `⋮` Menu:** View full itemized manifests in a centered MUI `Dialog`, and update **Priority**, **Status**, or **Assigned Driver** (or **Unassign**) through viewport-clamped floating submenus (`Popper`).

### 3. Delivery Driver Workspace (`/workspace`)
- **Live Route Summary KPIs:** Derived Redux metrics for **Assigned Stops**, **Completed Deliveries (`x / y`)**, and **Remaining COD Cash** (summed across active `Out for Delivery` stops).
- **Vertical Drag-and-Drop Route Sequencing:** Reorder assigned stops vertically with immediate `routeOrder` updates persisted to Redux/`localStorage`.
- **Manifest Inspection & Delivery Execution:** Open any stop's **Manifest Details** modal, mark stops **Delivered** or **Failed** (with a required failure-reason modal and quick-pick reason chips), or **Undo** an outcome.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Core & UI | React 19, TypeScript, Vite, Material UI (`@mui/material`, `@mui/icons-material`) |
| Design Tokens & Fonts | Material Design 3 palette (Night-Shift Indigo & Express Crimson), `@fontsource/outfit`, `@fontsource/commissioner`, `@fontsource/geist-mono` |
| State / Mock DB | Redux Toolkit (`createEntityAdapter`, `createAsyncThunk`, `createSelector`), `localStorage` persistence + cross-tab `storage` event sync |
| Drag & Drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (pointer + keyboard sensors) |
| Authentication | Firebase Authentication (modular v13 SDK, Email/Password) |
| Seed Data API | DummyJSON REST API (`/users?limit=25` + `/carts?limit=20`) |
| Routing | React Router v7 (`BrowserRouter`) |

---

## Architecture & Data Flow

```mermaid
flowchart LR
  DJ["DummyJSON API (/users + /carts)"] -->|"Initial empty seed"| MAP["Pure Mapper (buildShipments)"]
  FB["Firebase Auth (Email/Password)"] -->|"onAuthStateChanged"| AUTH["authSlice & usersSlice"]
  MAP --> STORE["Normalized Redux Store (users + shipments + filters)"]
  AUTH --> STORE
  STORE <-->|"Debounced write + storage event"| LS["localStorage (routedeck-db-v1)"]
  STORE -->|"Memoized & paginated selectors"| ADMIN["/admin (Dispatch Board + Master Table)"]
  STORE -->|"Per-driver selectors & KPIs"| DRIVER["/workspace (Driver Route & Execution)"]
```

### Project Structure

```text
src/
├── api/
│   └── dummyjson.ts              # Parallel fetch for DummyJSON users (25) & carts (20)
├── app/
│   ├── hooks.ts                  # Typed useAppDispatch & useAppSelector hooks
│   ├── persist.ts                # Debounced localStorage persistence + cross-tab storage sync
│   └── store.ts                  # Redux store configuration & preloaded state hydration
├── components/
│   ├── AppShell.tsx              # Shared sticky AppBar (role badge, Reset demo data, Logout)
│   ├── Chips.tsx                 # Semantic StatusChip, PriorityChip & RemainingBadge
│   ├── Logo.tsx                  # RouteDeck brand mark
│   ├── ManifestDialog.tsx        # Shared parcel manifest modal (/admin & /workspace)
│   ├── ManifestTable.tsx         # Itemized cart products & discounted COD total table
│   ├── SeedGate.tsx              # Triggers initial DummyJSON seeding + skeleton/retry UI
│   └── TruncatedText.tsx         # Single-line noWrap text with full-value Tooltip
├── config/
│   ├── firebase.ts               # Firebase initialization & missing-env guard
│   └── seedUsers.ts              # Seeded demo accounts & one-click credential helpers
├── features/
│   ├── actions.ts                # Cross-slice userLoggedIn & hydrateDb actions
│   ├── auth/                     # authSlice, Firebase authService & RequireRole route guard
│   ├── filters/                  # Search, multi-filter & pagination query state
│   ├── shipments/                # Entity adapter slice, pure mappers & memoized selectors
│   └── users/                    # Persisted user/driver registry & seed UID linking
├── pages/
│   ├── LoginPage.tsx             # Sign in / Create account card + demo credential chips
│   ├── NotFoundPage.tsx          # Role-aware 404 screen for unknown routes
│   ├── admin/                    # AdminPage, DispatchBoard (DnD) & MasterTable
│   └── workspace/                # WorkspacePage (KPIs + sortable stops) & FailDialog
├── utils/
│   └── format.ts                 # USD currency formatter & display-name helper
├── App.tsx                       # Route definitions (/login, /workspace, /admin, 404)
├── main.tsx                      # Providers (Redux, MUI Theme, CssBaseline)
├── theme.ts                      # Custom M3 MUI theme & semantic status/priority tokens
└── types.ts                      # Domain & DummyJSON TypeScript interfaces
```

---

## Key Engineering Decisions

- **Plain MUI `Table` instead of `DataGrid`:** Using idiomatic MUI `Table` + `TableContainer` (`tableLayout: 'fixed'`, proportional column widths) keeps all 11 columns fitting cleanly on desktop without an unnecessary horizontal scrollbar, preserves uniform `52px` single-line rows with `noWrap` + `Tooltip`s, and scrolls the entire table smoothly as one unit on narrower screens without requiring a commercial `DataGrid Pro` license.
- **Paginated Redux Query Layer (`selectPaginatedShipments`):** Rather than pulling all shipments into `MasterTable` and slicing inside the React component, `filtersSlice` owns `{ search, status, priority, city, page, pageSize }`. `selectFilteredShipmentIds` memoizes matching primary keys across page turns, and `selectPaginatedShipments` hydrates only the active page's entities (`LIMIT / OFFSET`) plus `total` — mirroring an RTK Query / REST pagination contract while row modals/menus use $O(1)$ `selectShipmentById` lookups.
- **DummyJSON 25 Users vs. 20 Carts:** DummyJSON's `cart.userId` values do not map 1-to-1 to the first 25 user IDs, so carts are paired **1-to-1 by index** in `buildShipments`, producing 20 complete shipments (`TRK-1001`–`TRK-1020`) and omitting the 5 unmatched users without a parcel manifest.
- **Automatic Seeded UID Linking:** Pre-assigned demo stops start against placeholder IDs (`seed-driver-1`, `seed-driver-2`) so `/admin` works immediately before any driver logs in. When a demo driver signs in via Firebase (even if they sign in *before* an admin on a fresh browser), their `users` record and pre-assigned shipments automatically link to their real Firebase `uid`.
- **Midpoint-Aware Cross-Container Drag-and-Drop:** `DispatchBoard` combines `pointerWithin` container detection with `closestCenter` card resolution and compares pointer `Y` against the target card's vertical midpoint so dropping on the lower half (or below the last card) appends cleanly after it rather than inserting before the last item.
- **Frontend-Only RBAC Trade-Off:** Because there is no custom backend, roles live in the client-side `users` registry (`admin@dispatch.demo` is seeded as `'admin'`; all other accounts register as `'user'`). In a production system with a backend, roles would be enforced via Firebase Custom Claims and server-side security rules.

---

## Local Setup Instructions

### 1. Clone & install dependencies

```bash
git clone https://github.com/jubayerCodes/routedeck.git
cd routedeck
npm install
```

### 2. Configure Firebase environment variables

1. In the [Firebase Console](https://console.firebase.google.com/), create a project and enable **Authentication → Sign-in method → Email/Password**.
2. Under **Authentication → Users**, create the three demo accounts listed at the top (`admin@dispatch.demo`, `driver@dispatch.demo`, `driver2@dispatch.demo`) with password `Demo@123`.
3. Register a **Web app** in **Project settings → General → Your apps** and copy the config values.
4. Copy `.env.example` to `.env` and populate your keys:

```bash
cp .env.example .env
```

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
VITE_FIREBASE_APP_ID=1:000000000000:web:0000000000000000

# Optional: password filled by the demo credential chips (defaults to Demo@123)
# VITE_DEMO_PASSWORD=Demo@123
```

### 3. Start the development server

```bash
npm run dev
```

### 4. Lint & production build

```bash
npm run lint
npm run build
npm run preview
```

---

## Deploying to Vercel

1. Import the GitHub repository into Vercel (Vite is detected automatically at the repository root).
2. Add the `VITE_FIREBASE_*` (and optional `VITE_DEMO_PASSWORD`) environment variables in Vercel Project Settings.
3. `vercel.json` rewrites all SPA routes (`/login`, `/workspace`, `/admin`, and 404 paths) to `/index.html`.
4. Add your deployed `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**.
