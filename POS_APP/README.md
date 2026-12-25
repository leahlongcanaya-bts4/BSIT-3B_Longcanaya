# POS App — Angular Point of Sale & Inventory

A standalone Angular 22 application (zoneless, signals, Angular Router) for point of sale, inventory, sales history, reporting, and user roles. Data is stored in the browser via `localStorage`; no backend or database setup is needed.

## Run

From `POS_APP/`:

```bash
npm install      # only needed if node_modules is not already linked/present
npm start        # opens http://localhost:4200
```

To create a production build:

```bash
npm run build    # output in dist/pos-app/browser
```

> In this workspace, `POS_APP/node_modules` is a directory junction to `Angular-Components-with-portfolio/node_modules` (Angular 22.3.2 / CLI 22.3.2 / TypeScript 6.0.3) so the app builds without downloading packages. If you copy `POS_APP/` elsewhere, run `npm install` there.

## Demo Accounts

| Role | Username | Password | Access |
|---|---|---|---|
| Admin | `admin` | `admin123` | Full access (Dashboard, Sell, Inventory, Sales, Reports, Users) |
| Cashier | `cashier` | `cashier123` | Sell only |

Click a demo account on the login screen to sign in directly. Routes are guarded: cashiers are redirected to `/sell` if they open an admin URL directly.

## Architecture

- `src/app/models/pos.models.ts` — domain interfaces (`User`, `Product`, `SaleItem`, `Transaction`, …)
- `src/app/services/pos-store.service.ts` — signal-based state, seed data, localStorage persistence, and all mutations
- `src/app/services/auth.service.ts` — login/logout, session restore, `isAdmin` computed signal
- `src/app/services/print.service.ts` & `toast.service.ts` — receipt/report printing and notifications
- `src/app/guards/auth.guard.ts` — `authGuard`, `loginGuard`, `roleGuard(role)`
- `src/app/components/` — standalone components: `login`, `app-shell`, `dashboard`, `sell`, `receipt`, `inventory`, `sales`, `reports`, `users`
- `src/app/utils/` — currency/date/analytics helpers and print HTML builders
- `src/styles.css` — shared styling and print styles

## Features

- **Dashboard (Admin):** today's revenue, transaction count, low-stock alerts, recent receipts.
- **Product / Inventory (Admin):** add, edit, delete products; SKU, category, price, stock, reorder level, search and low-stock filters.
- **Sales / Transactions:** product catalog cart with quantity controls and stock enforcement; admin can view receipts and void sales (restoring stock).
- **Payment:** cash tendered with quick amount buttons, automatic change computation, insufficient-funds check, printable receipt.
- **Reports (Admin):** today / last 7 days / custom date range; daily sales breakdown with bar chart, top-selling items, printable report.
- **Users / Roles (Admin):** add/edit users, change roles, activate/deactivate, reset passwords, guards against removing the last active admin.

## Data & Reset

Data is saved under the `pos_app_data_v1` localStorage key, seeded with sample products, users, and 7 days of sales. Sign in as Admin and use **Users & Roles → Reset Demo Data** to restore the original samples.

> Demo credentials are stored in plain text in localStorage; this is intended for a local prototype/classroom demo, not production use.
