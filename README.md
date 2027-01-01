# ManyataStore Backend (TypeScript + Node.js + Express)

REST API backend built with **TypeScript**, **Node.js**, and **Express** to serve the existing React + Vite frontend (`ManyataStore-Frontend`) without modifying any frontend files.

## What This Backend Provides

Matches the current frontend API contract in `src/api.ts`, `src/config.ts`, and `src/types.ts`:

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check with uptime and item counts |
| `GET` | `/api/products` | List all products (supports `?category=`, `?q=`, `?featured=true`) |
| `GET` | `/api/products/:id` | Get a single product by ID |
| `POST` | `/api/products` | Create a new product |
| `PUT` | `/api/products/:id` | Update a product |
| `DELETE` | `/api/products/:id` | Delete a product |
| `GET` | `/categories` | List all categories (exact route called by `fetchCategories()` in `src/api.ts`) |
| `GET` | `/api/categories` | Alias for `/categories` |
| `GET` | `/api/categories/:id` | Get a single category |
| `POST` | `/api/categories` | Create a new category |
| `GET` | `/api/banners` | Returns banners array (`[]` for now) |
| `GET` | `/api/orders` | List saved orders (ready for CheckoutPage) |
| `POST` | `/api/orders` | Place an order with server-side subtotal/delivery calculation |
| `GET` | `/api/contact` | List contact submissions |
| `POST` | `/api/contact` | Save a contact message (ready for ContactPage) |
| `GET` | `/images/products/*.svg` | Local product images served statically |

Data is stored in JSON files under `src/data/` (`products.json`, `categories.json`, `orders.json`, `contacts.json`) so you can run immediately with **no database setup required**.

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher

## How to Run Both Frontend and Backend

### 1. Start the Backend (Terminal 1)

```bash
cd ManyataStore-Backend
npm install
npm run dev
```

*(For a compiled production run: `npm run build && npm start`.)*
*(To run TypeScript type checking only: `npm run typecheck`.)*

Expected output:
```text
ManayaStore Backend (TypeScript) running on http://localhost:5000
  - Health:     http://localhost:5000/api/health
  - Products:   http://localhost:5000/api/products
  - Categories: http://localhost:5000/categories
```

### 2. Start the Frontend (Terminal 2)

```bash
cd ManyataStore-Frontend
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

## How to Verify It Is Working

1. Open `http://localhost:5000/api/health` — you should see `{"status":"ok", ...}` with `products: 12` and `categories: 12`.
2. Open `http://localhost:5000/api/products` — you should see the 12 seeded products (each with both `categoryId` and `category`, plus an `imageUrl` pointing to `http://localhost:5000/images/products/...`).
3. Open `http://localhost:5000/categories` — you should see the 12 seeded categories.
4. Open `http://localhost:3000` in your browser and open DevTools (**Network** tab):
   - Confirm `200 OK` for `GET /api/products` and `GET /categories` (no `"API failed, using fallback data"` console warnings).
   - Confirm 12 products render with images, sale badges, and working category filtering on `/shop`.

## Configuration (`.env`)

Included for local development (template in `.env.example`):

```env
PORT=5000
BASE_URL=http://localhost:5000
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```
