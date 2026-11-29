# Deploying SpendSmart AI on Render

This repository is configured for Render deployment with PostgreSQL persistence, environment-based secrets, CORS support, and SPA routing.

---

## Option 1: One-Click Blueprint Deployment (`render.yaml`) — Recommended

1. Push your latest code to GitHub (make sure `spendsmart-ai/backend/.env` is **not** committed).
2. Open the [Render Dashboard](https://dashboard.render.com/) and click **New +** -> **Blueprint**.
3. Connect your GitHub repository. Render will detect `render.yaml` at the repo root and provision:
   - **`spendsmart-db`**: Managed PostgreSQL database (persists registered users, transactions, rewards, and coupons across restarts).
   - **`spendsmart-backend`**: FastAPI + ML backend (`Python 3.12.3`) with health check at `/api/health`.
   - **`spendsmart-frontend`**: Vite/React static site (`Node 22.12.0`) wired to the backend via `VITE_API_URL` and configured with SPA rewrite (`/* -> /index.html`).
4. When prompted during Blueprint setup (or in **Environment** later), optionally set:
   - `GEMINI_API_KEY`: Your Google Gemini API key for live AI chat & reward recommendations (if omitted, the built-in offline advisor fallback works automatically).
   - `ALLOWED_ORIGINS`: Only needed if you attach a custom domain to the frontend (e.g. `https://app.yourdomain.com`). All `*.onrender.com` origins are automatically allowed when running on Render.
5. Wait for all services to finish deploying, then open your `spendsmart-frontend` URL, register a new account or click **Explore as Guest**, and start using the app.

> **Note on Render Free Tier:** Free Web Services spin down after 15 minutes of inactivity, so the first request after idle may take 30–50 seconds to wake up. Also note that Render's free PostgreSQL tier expires after 30 days unless upgraded or swapped with an external PostgreSQL `DATABASE_URL` (e.g., Neon or Supabase).

---

## Option 2: Manual Setup on Render Dashboard

### 1. Create a PostgreSQL Database
- In Render: **New +** -> **PostgreSQL** -> copy the **Internal Database URL** (or External URL).

### 2. Deploy the Backend Web Service
- **Root Directory**: `spendsmart-ai/backend`
- **Runtime**: `Python 3`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `PYTHON_VERSION` = `3.12.3`
  - `DATABASE_URL` = `<your PostgreSQL connection string>`
  - `SECRET_KEY` = `<generate a random 32+ char string>`
  - `GEMINI_API_KEY` = `<optional Gemini API key>`

### 3. Deploy the Frontend Static Site
- **Root Directory**: `spendsmart-ai/frontend`
- **Build Command**: `npm ci && npm run build`
- **Publish Directory**: `dist`
- **Environment Variables**:
  - `NODE_VERSION` = `22.12.0`
  - `VITE_API_URL` = `https://<your-backend-service>.onrender.com`
- **Redirects/Rewrites**:
  - Source: `/*` -> Destination: `/index.html` -> Action: **Rewrite**
