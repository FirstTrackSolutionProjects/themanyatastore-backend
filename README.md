# Manyatamart (ManyataStore) — Backend API

The backend repository for **Manyatamart** (`themanyatastore.com`), a multi-role online grocery and everyday essentials marketplace built with **TypeScript**, **Node.js**, **Express**, and **Sequelize ORM (MySQL)**.

It handles authentication, role-based access control (RBAC), product & category management, inventory-safe checkout, referrals, product reviews, partner issue reporting, contact submissions, and live storefront configuration.

---

## Tech Stack

- **Runtime:** Node.js (v18+)
- **Language:** TypeScript (strict mode)
- **Framework:** Express.js
- **Database & ORM:** MySQL + Sequelize (`mysql2`)
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`
- **Dev Tooling:** `tsx watch` for hot reload, `tsc` for production builds

## User Roles (RBAC)

| Role | Access |
| :--- | :--- |
| **`customer`** | Browse catalog, submit reviews, checkout orders, track order history, edit profile, and manage referral invites/points. |
| **`partner`** | Register a seller store (requires owner approval before listing), manage **only their own products** (price, MRP, sale price, stock, unit, category, image, active state), view their own sales/revenue stats, and report problems to the owner via support tickets. |
| **`super_admin`** | Full store owner access: analytics overview, approve/suspend partners and inspect their metrics, see which partner created each product and toggle active/featured, update any order status, manage categories, reply to partner tickets, read contact inbox, and edit live storefront settings (`site_settings`). |

## Folder Structure

```text
ManyataStore-Backend/
├── .env.example              # Environment variable template
├── .env                      # Local config (gitignored; create from .env.example)
├── package.json              # Scripts and dependencies
├── tsconfig.json             # TypeScript compiler config (rootDir: src, outDir: dist)
├── public/images/products/   # Static backend-hosted product images
└── src/
    ├── server.ts             # Entry point (DB connect, optional auto-sync, HTTP server)
    ├── app.ts                # Express middleware, CORS, security, route mounts
    ├── types.ts              # Shared TypeScript types & Express Request augmentation
    ├── config/
    │   ├── env.ts            # Typed env loader & validation
    │   └── database.ts       # Sequelize MySQL connection & pool config
    ├── models/
    │   └── index.ts          # All Sequelize models & associations
    ├── db/
    │   ├── sync.ts           # Schema sync/migration runner (`npm run db:sync`)
    │   └── seed.ts           # Idempotent seed script (`npm run db:seed`)
    ├── middleware/
    │   ├── auth.ts           # JWT `authenticate` & `authorize(...roles)` guards
    │   └── errorHandler.ts   # 404 & Sequelize/HTTP error handler
    ├── routes/
    │   ├── healthRoutes.ts   # GET /api/health
    │   ├── authRoutes.ts     # /auth & /api/auth (register, login, me)
    │   ├── categoryRoutes.ts # /categories & /api/categories
    │   ├── productRoutes.ts  # /api/products & /api/products/:id/reviews
    │   ├── customerRoutes.ts # /customer & /api/customer (dashboard, profile, referrals)
    │   ├── orderRoutes.ts    # /api/orders (transactional checkout)
    │   ├── partnerRoutes.ts  # /api/partner (dashboard, own products CRUD, tickets)
    │   ├── adminRoutes.ts    # /api/admin (overview, partners, products, orders, categories, tickets, inbox, settings)
    │   ├── contactRoutes.ts  # POST /api/contact
    │   └── settingsRoutes.ts # GET /api/settings
    └── utils/
        ├── helpers.ts        # slugify, referral code & order number generators
        ├── serializers.ts    # Safe API response serializers (strips password hashes)
        └── settings.ts       # Default & live `site_settings` loader
```

---

## Prerequisites

1. **Node.js v18 or higher** (`node -v`) and **npm v9+** (`npm -v`)
2. **MySQL 8.x or MariaDB** running locally — either:
   - **XAMPP** (recommended for quick local Windows setup — [apachefriends.org](https://www.apachefriends.org/))
   - **MySQL Community Server** ([dev.mysql.com](https://dev.mysql.com/downloads/installer/))
   - Or Homebrew MySQL on macOS (`brew install mysql && brew services start mysql`)

---

## Step-by-Step Local Setup

### 1. Start MySQL & Create the Database

**If using XAMPP (Windows):**
1. Open **XAMPP Control Panel** and click **Start** next to **MySQL** (green highlight on port `3306`).
2. Create the database using **any one** of these methods:
   - **XAMPP Shell button** (click **Shell** on the right panel of XAMPP):
     ```bash
     mysql -u root -e "CREATE DATABASE IF NOT EXISTS manyatastore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
     ```
   - **Windows PowerShell (calling XAMPP's `mysql.exe` directly):**
     ```powershell
     & "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS manyatastore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
     ```
     *(If installed on `D:\`, replace `C:\xampp` with `D:\xampp`.)*
   - **phpMyAdmin:** Start **Apache** in XAMPP, click **Admin** next to MySQL, open the **SQL** tab, paste the `CREATE DATABASE ...;` query above, and click **Go**.

**If using standalone MySQL (Windows / macOS / Linux):**
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS manyatastore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```
*(In Windows PowerShell, if `mysql` is not on PATH, run `& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "CREATE DATABASE IF NOT EXISTS manyatastore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`.)*

---

### 2. Configure Environment Variables (`.env`)

If `.env` does not exist yet, copy `.env.example` to `.env`:

- **Windows PowerShell:** `Copy-Item .env.example .env`
- **macOS / Linux:** `cp .env.example .env`

Open `.env` and confirm the values match your MySQL setup:

| Variable | Local Default (XAMPP) | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Set to `production` when deployed |
| `PORT` | `5000` | HTTP port for the Express API |
| `BASE_URL` | `http://localhost:5000` | Public API base URL |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed frontend URLs |
| `JWT_SECRET` | *(change in prod)* | Long random string used to sign JWTs |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `DB_DIALECT` | `mysql` | Sequelize SQL dialect |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `manyatastore` | Database name created in Step 1 |
| `DB_USER` | `root` | MySQL username |
| `DB_PASSWORD` | *(empty for XAMPP)* | MySQL password (set if standalone MySQL) |
| `DB_SSL` | `false` | Set `true` if managed prod MySQL requires TLS |
| `DB_LOGGING` | `false` | Set `true` to print raw SQL queries in console |
| `DB_AUTO_SYNC` | `true` | Auto-syncs models on boot in dev (set `false` in prod) |
| `SEED_*` | *(see `.env.example`)* | Credentials used **only** when running `npm run db:seed` |

---

### 3. Install Dependencies, Sync Database & Seed Data

```bash
npm install
npm run typecheck
npm run db:sync
npm run db:seed
```

### 4. Start the Backend Server

```bash
npm run dev
```

You should see:
```text
Database connected: mysql://127.0.0.1:3306/manyatastore
Sequelize models synchronized with database.
ManyataStore API (development) listening on http://localhost:5000
```

Verify health in your browser: **http://localhost:5000/api/health**
```json
{
  "status": "ok",
  "database": "connected",
  "counts": { "products": 22, "categories": 15 }
}
```

---

## Database Schema Sync & Migration Commands

Whenever you pull new backend changes that add tables or columns:

| Command | What It Does | Safe for Existing Data? |
| :--- | :--- | :--- |
| `npm run db:sync` | Creates any **missing** tables only. Does not alter existing columns. | Yes |
| `npm run db:sync -- --alter` | Updates existing tables in-place to match the latest Sequelize models (adds new columns/indexes). **Run this after pulling schema updates.** | Yes (back up prod DB first) |
| `npm run db:sync -- --force` | **DROPS and recreates all tables from scratch.** Destroys all rows. | **NO — dev reset only** |
| `npm run db:seed` | Idempotently inserts default `site_settings`, 15 categories, 22 products, and the 3 role accounts from `.env`. Safe to re-run (uses `findOrCreate`). | Yes |

**Typical workflow after `git pull`:**
```bash
npm install
npm run db:sync -- --alter
npm run db:seed
npm run dev
```

*(Note on `--` in npm: keep the double dash `npm run db:sync -- --alter` so npm forwards `--alter` to `src/db/sync.ts`.)*

---

## Default Seeded Accounts (Local Dev Only)

Created by `npm run db:seed` using the `SEED_*` variables in `.env`:

- **Super Admin (Owner):** `owner@themanyatastore.com` / `ChangeMe@Admin123`
- **Partner (Approved Seller):** `partner@themanyatastore.com` / `ChangeMe@Partner123`
- **Customer:** `customer@themanyatastore.com` / `ChangeMe@Customer123`

> **Security:** Always replace all `SEED_*` passwords and `JWT_SECRET` with strong unique secrets before deploying to production.

---

## API Reference

### Public & Auth
- `GET /api/health` (and `/health`) — Server & DB connectivity check
- `GET /api/settings` — Public live storefront configuration
- `GET /api/categories` (and `/categories`) — Visible categories (`?includeHidden=true` for admin)
- `GET /api/products` — Active catalog (`?category=<id>`, `?q=<search>`, `?featured=true`)
- `GET /api/products/:id` — Single product details (with computed `inStock`, `rating`, `reviewCount`)
- `GET /api/products/:id/reviews` — Product reviews from MySQL
- `POST /api/products/:id/reviews` — Submit a review (`{ author, rating, comment }`)
- `POST /api/contact` — Submit a contact form message
- `POST /auth/register` (and `/api/auth/register`) — Register as `customer` or `partner` (`accountType: 'partner'` + `businessName`)
- `POST /auth/login` (and `/api/auth/login`) — Login and receive `{ token, user }`
- `GET /auth/me` (and `/api/auth/me`) — Validate Bearer token and fetch current user

### Authenticated — Customer (`Authorization: Bearer <token>`)
- `GET /api/customer/dashboard` — Profile, stats, and order history
- `PUT /api/customer/profile` — Update name and phone
- `GET /customer/referrals` (and `/api/customer/referrals`) — Referral code, stats, and invited friends
- `GET /api/orders` — Current user's orders
- `POST /api/orders` — Place order inside a Sequelize transaction (validates/decrements stock, computes totals server-side from live `site_settings`, credits referral reward points on first order)

### Authenticated — Partner (`partner` or `super_admin`)
- `GET /api/partner/dashboard` — Store profile, metrics, own products, recent sales, tickets
- `GET /api/partner/products` — Partner's own products
- `POST /api/partner/products` — Create product (requires `approvalStatus === 'approved'`)
- `PUT /api/partner/products/:id` — Update own product (price, MRP, sale price, stock, unit, category, image, active)
- `DELETE /api/partner/products/:id` — Delete product (soft-archives if referenced by past orders)
- `GET /api/partner/tickets` & `POST /api/partner/tickets` — View & submit support issues to owner

### Authenticated — Super Admin (`super_admin` only)
- `GET /api/admin/overview` — Store-wide revenue, orders, customers, partners, low stock, tickets, inbox counts
- `GET /api/admin/partners` — All partners with product counts, units sold, revenue, open tickets
- `PATCH /api/admin/partners/:userId/status` — Approve, suspend, or set pending
- `GET /api/admin/products` — All products with creator partner info (`?partnerId=<id>`)
- `PATCH /api/admin/products/:id` — Toggle `isActive` / `isFeatured`, update price/stock/category
- `GET /api/admin/orders` & `PATCH /api/admin/orders/:id/status` — Manage all orders & statuses
- `POST /api/admin/categories` & `PATCH /api/admin/categories/:id` — Create / toggle visibility
- `GET /api/admin/tickets` & `PATCH /api/admin/tickets/:id` — Reply to & resolve partner issues
- `GET /api/admin/contacts` & `PATCH /api/admin/contacts/:id/read` — Read contact inbox
- `GET /api/admin/settings` & `PUT /api/admin/settings` — Update live storefront configuration

---

## Production Build & Deployment Checklist

1. Set `NODE_ENV=production`, `DB_AUTO_SYNC=false`, and a strong random `JWT_SECRET` in your host environment.
2. Set `CORS_ORIGINS` to your exact production frontend domain(s) (e.g. `https://themanyatastore.com`).
3. Set `DB_SSL=true` if your managed MySQL provider requires TLS/SSL.
4. Run schema sync carefully against production (`npm run db:sync -- --alter` after backing up).
5. Build and start:
   ```bash
   npm run build
   npm start
   ```

---

## Troubleshooting

### 1. `CREATE: The term 'CREATE' is not recognized` (PowerShell)
You pasted SQL directly into PowerShell instead of MySQL. Run it through `mysql`:
```powershell
& "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS manyatastore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 2. `mysql: The term 'mysql' is not recognized`
`mysql.exe` is not on your Windows `PATH`. Either:
- Click the **Shell** button inside **XAMPP Control Panel** and run `mysql -u root -e "..."` there, OR
- Call it by full path: `& "C:\xampp\mysql\bin\mysql.exe"` (or `C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe`).

### 3. `SequelizeConnectionRefusedError: connect ECONNREFUSED 127.0.0.1:3306`
- MySQL is not running. Open XAMPP Control Panel and click **Start** next to **MySQL** (must be green on port `3306`).
- Check that `DB_PORT` in `.env` matches the port shown in XAMPP.

### 4. `ER_ACCESS_DENIED_ERROR` (Access denied for user 'root'@'localhost')
- **XAMPP default** has an empty password → leave `DB_PASSWORD=` blank in `.env`.
- **Standalone MySQL** requires the password you set during install → enter it in `DB_PASSWORD=...`.

### 5. `ER_BAD_DB_ERROR: Unknown database 'manyatastore'`
Create the database first (Step 1), then re-run `npm run db:sync` and `npm run db:seed`.

### 6. `Unknown column ...` or `Table doesn't exist` after `git pull`
The database schema is behind the latest code. Run:
```bash
npm run db:sync -- --alter
npm run db:seed
```

### 7. `EADDRINUSE: address already in use :::5000`
Another terminal is already running the backend. Close it, or find and stop it:
- **Windows PowerShell:** `Get-NetTCPConnection -LocalPort 5000 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`
- **macOS / Linux:** `lsof -ti:5000 | xargs kill -9`

### 8. `CORS origin not allowed`
Add your exact frontend URL (including port, e.g. `http://localhost:3000` or `http://localhost:5173`) to `CORS_ORIGINS` in `.env`, then restart the backend.

### 9. `Missing required environment variable: JWT_SECRET`
In `NODE_ENV=production`, `JWT_SECRET` is required with no fallback. Set it in `.env` or your hosting dashboard.

### 10. `Invalid or expired session token`
Log out and log back in (or clear `localStorage` keys `token` and `user` in browser DevTools → Application → Local Storage). This happens if `JWT_SECRET` changed or the token expired.

### 11. Need a completely clean local database reset?
```bash
npm run db:sync -- --force
npm run db:seed
```
*(Warning: deletes all local orders, users, reviews, and custom products.)*
