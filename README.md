# Factori.com AI Quotation Assistant

Conversational AI procurement assistant (`@factori/web`, `@factori/quote-widget`, `@factori/api`, `@factori/shared`) supporting both **Chat** and **Voice** modes across **English**, **Tamil (`தமிழ்`)**, and **Hindi (`हिन्दी`)**.

## Key Features

- **Natural 11-Field Collection:** Extracts multiple requirements from natural-language messages (`category`, `product`, `quantity`, `purposeOfProcurement`, `deliveryTimeline`, `state`, `city`, `preferredLanguage`, `name`, `email`, `phone`), auto-matches categories from Factori's 153-category taxonomy, enforces a **100-unit minimum order quantity**, and collects customer contact details last unless explicitly introduced.
- **Database-First Pricing + Web Fallback:** Queries PostgreSQL `CatalogItem` and state-wise `ShippingZone` (36 Indian States & UTs) first, falling back to Firecrawl / `cheerio` external discovery (`CrawlCache`, 24h TTL) only when no exact SKU exists. Never fabricates prices (`price_unavailable` state when unverified).
- **CMO Estimate Summary & Plain Invoice PDF:** Presents an executive CMO response above a clean estimate card with a single-page plain invoice PDF download (`jsPDF` vector export for English; Unicode Canvas-to-PDF for Tamil/Hindi).
- **Multilingual & Voice Parity:** Shares one session state across Chat and Voice, confirms ambiguous spoken numbers/phones before locking values, and translates assistant history cleanly on mid-conversation language switches.

## Monorepo Structure

```text
apps/
  api/        # Express + Prisma PostgreSQL API (@factori/api)
  web/        # Next.js 15 storefront + /get-quote page (@factori/web)
packages/
  shared/     # Zod schemas, 153 categories, Indian states/cities, EN/TA/HI i18n (@factori/shared)
  quote-widget/ # Reusable React + Tailwind UI & standalone Vite embed bundle (@factori/quote-widget)
docs/
  QUOTE_PRICING_AND_CRAWLING.md
```

## Local Development Setup

1. **Create Environment Files** (keep real keys only in untracked `.env` / `.env.local` files):
   - Copy `apps/api/.env.example` to `apps/api/.env` and set `GEMINI_API_KEY` (and optionally `FIRECRAWL_API_KEY`).
   - Copy `apps/web/.env.example` to `apps/web/.env.local` (`NEXT_PUBLIC_API_URL="http://localhost:4000"`).
2. **Start PostgreSQL (Docker on port `5433`):**
   ```powershell
   npm run db:up
   ```
   *(If using an existing local Postgres on port `5432`, run `apps/api/prisma/init_local_db.sql` and update `DATABASE_URL` in `apps/api/.env`.)*
3. **Push Schema & Seed Catalog:**
   ```powershell
   npm run db:push
   npm run db:seed
   ```
4. **Build Shared Package & Run Dev Servers:**
   ```powershell
   npm run build:shared
   npm run dev:api   # Express API on http://localhost:4000
   npm run dev:web   # Next.js App on http://localhost:3000/get-quote
   ```
5. **Run Automated Tests & Full Build:**
   ```powershell
   npm test
   npm run build
   ```

---

## Production Deployment Guide (Netlify + Render + Neon)

Recommended live stack for this monorepo:
- **Frontend (`apps/web`):** **Netlify** via [netlify.toml](file:///e:/factori/netlify.toml) (`@netlify/plugin-nextjs`)
- **Backend (`apps/api`):** **Render** Web Service via [render.yaml](file:///e:/factori/render.yaml) *(alternative: Railway Node service)*
- **Database (PostgreSQL 16):** **Neon** managed PostgreSQL *(alternative: Supabase or Railway Postgres)*

### Step 1: Provision Neon PostgreSQL & Push Seed Data
1. Create a free PostgreSQL project on **Neon** (`neon.tech`) and copy the pooled/direct connection string (must include `?sslmode=require`).
2. Push the Prisma schema and seed the 16 SKUs + 36 Indian shipping zones against your Neon database URL:
   ```powershell
   $env:DATABASE_URL="postgresql://<user>:<password>@<neon-host>/<db>?sslmode=require"
   npm run db:push
   npm run db:seed
   ```

### Step 2: Deploy `@factori/api` on Render
1. Push this repository to GitHub (`.gitignore` excludes `.env`, `.env.*`, `node_modules/`, `dist/`, `.next/`).
2. On **Render**, create a **Blueprint** or **New Web Service** connected to your GitHub repo (uses [render.yaml](file:///e:/factori/render.yaml)):
   - **Build Command:** `npm install --include=dev && npm run build:shared && npm run db:generate --workspace=apps/api && npm run build:api`
   - **Start Command:** `npm run start --workspace=apps/api`
   - **Health Check Path:** `/api/health`
3. Add the following **Environment Variables** in Render:
   - `NODE_ENV=production`
   - `DATABASE_URL` → your Neon Postgres URL (`?sslmode=require`)
   - `GEMINI_API_KEY` → your Gemini API key
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `FIRECRAWL_API_KEY` → your Firecrawl API key (optional; falls back to `cheerio`)
   - `FACTORI_BASE_URL=https://factori.com`
   - `CORS_ORIGIN` → set to your Netlify HTTPS URL after Step 3
4. Verify `https://<your-render-service>.onrender.com/api/health` returns `"ok": true`, `"dbConnected": true`, and `"catalogCount": 16`.
   *(Note: Render's Free tier sleeps after 15 minutes of inactivity, causing a ~30–50s wake-up delay on the first request. Use Render Starter or Railway for always-on responses.)*

### Step 3: Deploy `@factori/web` on Netlify
1. On **Netlify**, import the same GitHub repository; Netlify reads [netlify.toml](file:///e:/factori/netlify.toml):
   - **Build Command:** `npm run build:shared && npm run build:web`
   - **Publish Directory:** `apps/web/.next`
2. In **Site configuration → Environment variables**, set:
   - `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com` *(no trailing slash)*
3. Deploy the site, copy its live `https://<your-site>.netlify.app` URL, and set `CORS_ORIGIN=https://<your-site>.netlify.app` on Render so browser requests succeed.

### Developer Keys vs. Production Keys
- **No hardcoded keys:** All secrets (`GEMINI_API_KEY`, `FIRECRAWL_API_KEY`, `DATABASE_URL`) are read exclusively from `.env` locally or encrypted hosting environment variables in production.
- **Reusing dev keys:** The same Google AI Studio (`GEMINI_API_KEY`) and Firecrawl (`FIRECRAWL_API_KEY`) keys work in production for a portfolio/take-home deployment. For higher public traffic, create dedicated **production-scoped keys** with billing/quota alerts so local development never exhausts production rate limits, and remember that `DATABASE_URL` and `CORS_ORIGIN` must always be replaced with your Neon and Netlify production values.
