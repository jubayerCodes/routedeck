# RouteDeck — Logistics & Delivery Route Dispatch Console

A single-page last-mile delivery dispatch and driver route execution console built with **React 19**, **TypeScript**, **Material UI (MUI)**, **Redux Toolkit**, **Firebase Authentication**, and **DummyJSON**.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend & UI | React 19 + TypeScript (Vite), Material UI (`@mui/material`, `@mui/icons-material`) |
| Typography | Outfit (headings & KPIs), Commissioner (body & tables), Geist Mono (tracking IDs & COD currency) |
| State / Mock DB | Redux Toolkit (`createEntityAdapter`, `createAsyncThunk`, `createSelector`), persisted to `localStorage` with cross-tab `storage` sync |
| Drag & Drop | `@dnd-kit/core` + `@dnd-kit/sortable` (pointer + keyboard accessible) |
| Authentication | Firebase Authentication (Email/Password sign-in & driver self sign-up) |
| Seed Data API | DummyJSON (`/users?limit=25` + `/carts?limit=20`) |
| Routing | React Router (`BrowserRouter`) — strict 3-route architecture: `/login`, `/workspace`, `/admin` |

---

## Demo Accounts

Create these three Email/Password accounts in your Firebase project (or click the **Fill Admin / Fill Driver 1 / Fill Driver 2** chips on `/login`):

| Role | Email | Password | Home Route |
|---|---|---|---|
| **Admin (Dispatch Manager)** | `admin@dispatch.demo` | `Demo@123` | `/admin` |
| **Normal User (Driver 1)** | `driver@dispatch.demo` | `Demo@123` | `/workspace` |
| **Normal User (Driver 2)** | `driver2@dispatch.demo` | `Demo@123` | `/workspace` |

> You can also create a new account directly from the **Create account** toggle on `/login`. Every newly registered account is automatically added to the persisted `users` registry with the `'user'` (driver) role and immediately appears in the Admin's driver queue selector and row assignment menu.

---

## Local Setup Instructions

### 1. Install dependencies

```bash
git clone https://github.com/jubayerCodes/routedeck.git
cd routedeck
npm install
```

### 2. Configure Firebase environment variables

1. In the [Firebase Console](https://console.firebase.google.com/), create a project and enable **Authentication → Sign-in method → Email/Password**.
2. Under **Authentication → Users**, add the three demo accounts listed above with password `Demo@123` (or set `VITE_DEMO_PASSWORD` to match).
3. Register a **Web app** in **Project settings → General → Your apps** and copy the config keys.
4. Copy `.env.example` to `.env` and fill in your keys:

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

### 3. Run locally

```bash
npm run dev
```

### 4. Production build & lint

```bash
npm run lint
npm run build
npm run preview
```

---

## Deploying to Vercel

1. Push the repository to GitHub and import it into Vercel.
2. Add the `VITE_FIREBASE_*` environment variables in Vercel Project Settings.
3. `vercel.json` is pre-configured to rewrite all SPA routes (`/login`, `/workspace`, `/admin`) to `/index.html`.
4. After the first deploy, add your `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**.

---

## Architecture & Design Decisions

- **Plain MUI `Table` instead of `DataGrid`:** Using idiomatic MUI `Table` + `TableContainer` (`tableLayout: 'fixed'`, proportional column widths) keeps all 11 columns fitting cleanly across desktop viewports without an unnecessary horizontal scrollbar, maintains uniform `52px` single-line rows with `noWrap` truncation and `Tooltip`s, and scrolls the entire table smoothly as one unit on narrower viewports.
- **Manifest modal & expandable row actions menu:** Clicking the manifest summary or choosing **View manifest** from a row's three-dot menu opens a centered MUI `Dialog` with the full item breakdown, recipient details, COD total, and any driver failure note. **Change priority**, **Change status**, and **Assign / reassign driver** live inside the same compact three-dot menu as expandable sections so table rows display clean read-only Priority and Status chips.
- **DummyJSON 25 users vs. 20 carts:** DummyJSON's `cart.userId` values do not map 1-to-1 to the first 25 users, so carts are paired **1-to-1 by index** (`buildShipments` in `src/features/shipments/mappers.ts`) producing 20 complete shipments (`TRK-1001`–`TRK-1020`). The 5 unmatched users without a parcel manifest are omitted.
- **Seeded UID linking:** Pre-assigned demo shipments start against placeholder driver IDs (`seed-driver-1`, `seed-driver-2`) so the Admin console works before any driver has logged in. On a demo driver's first Firebase login, `userLoggedIn` seamlessly links their seeded record and pre-assigned stops to their real Firebase `uid`.
- **Normalized Redux + cross-tab sync:** Both `users` and `shipments` use `createEntityAdapter`, with memoized `createSelector` selectors for per-driver routes, KPIs, city options, and multi-filter search. State is persisted under `routedeck-db-v1` in `localStorage` and synchronized across open browser tabs via the `window` `storage` event.
- **Frontend-only RBAC:** Because there is no custom backend, user roles live in the client-side `users` registry (`admin@dispatch.demo` is seeded as `'admin'`; all other accounts default to `'user'`). In production, roles would be enforced via Firebase Custom Claims and backend security rules.
