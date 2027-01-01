# Manyatamart Backend — Deployment Guide (Render & AWS)

## Before Deploying (Database)

1. Provision a managed **MySQL 8** database (e.g., **Aiven**, **PlanetScale/TiDB**, **Railway MySQL**, or **AWS RDS for MySQL**).
2. Copy the connection details: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.
3. From your local machine (or CI shell) with those prod env vars set, sync & seed the schema once:
   ```bash
   DB_HOST=... DB_PORT=3306 DB_NAME=... DB_USER=... DB_PASSWORD=... DB_SSL=true npm run db:sync -- --alter
   DB_HOST=... DB_PORT=3306 DB_NAME=... DB_USER=... DB_PASSWORD=... DB_SSL=true npm run db:seed
   ```

## Option 1: Deploy on Render (Fastest)

1. Push `ManyataStore-Backend` to GitHub.
2. In Render Dashboard → **New** → **Blueprint** (auto-reads `render.yaml`) OR **Web Service**:
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set all environment variables:
   - `NODE_ENV=production`
   - `DB_DIALECT=mysql`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true`, `DB_AUTO_SYNC=false`
   - `JWT_SECRET` (auto-generated strong secret)
   - `CORS_ORIGINS=https://your-frontend.netlify.app` (your deployed frontend URL, no trailing slash)
4. Deploy and verify `https://your-api.onrender.com/api/health` returns `{"status":"ok","database":"connected"}`.

## Option 2: Deploy on AWS (EC2 / Elastic Beanstalk + RDS MySQL)

1. Create an **RDS MySQL** instance in the same VPC/region and allow inbound TCP `3306` from your EC2 security group.
2. Launch an **Ubuntu EC2** instance (Node.js 20+), clone this repo, create `.env` with production values, then:
   ```bash
   npm ci
   npm run build
   npm run db:sync -- --alter
   npm run db:seed
   npm install -g pm2
   pm2 start dist/server.js --name manyatamart-api
   pm2 save
   ```
3. Put **Nginx** with **Let's Encrypt SSL** (`certbot`) in front, reverse-proxying port `443` → `http://127.0.0.1:5000`.
