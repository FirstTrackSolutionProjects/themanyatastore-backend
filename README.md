# ManyataStore Backend (TypeScript + Express + Sequelize / MySQL)

Production-ready REST API powering the ManyataStore React + Vite frontend with **Sequelize ORM (MySQL)**, **JWT authentication**, and **role-based access control (RBAC)**.

## Roles

- **`customer`** — Browse & search products, checkout orders, track order history, manage profile, and earn referral rewards.
- **`partner`** — Register a seller store (owner approval required before listing), manage own products/pricing/stock, view own sales & revenue stats, and submit support tickets/issues.
- **`super_admin`** — Full store control: live site settings (announcement bar, hero copy, delivery threshold & fees, maintenance mode), partner approvals/suspension & performance metrics, cross-partner product moderation (shows which partner created each product), order status management, category management, support ticket replies, and contact inbox.

## Quick Local Setup (MySQL + Sequelize)

1. **Create a MySQL database locally** (in MySQL Workbench, phpMyAdmin, or CLI):
   ```sql
   CREATE DATABASE manyatastore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. **Configure `.env`** (already included with local defaults from `.env.example`):
   - Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
   - Change `JWT_SECRET` to a long random string before deploying to production
3. **Install dependencies, sync schema & seed initial data**:
   ```bash
   npm install
   npm run db:sync
   npm run db:seed
   ```
4. **Start the server**:
   ```bash
   npm run dev
   ```
   Production build & start:
   ```bash
   npm run build
   npm start
   ```

## Scripts

- `npm run dev` — Start dev server with `tsx watch`
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled `dist/server.js`
- `npm run typecheck` — Type-check without emitting files
- `npm run db:sync` — Create/sync Sequelize tables in MySQL (`--alter` or `--force` flags supported)
- `npm run db:seed` — Seed default site settings, categories, products, and initial accounts from `.env`
