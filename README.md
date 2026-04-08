# QueryAI — AI-Powered E-Commerce Analytics

One integrated app: login page + full dashboard, backed by your real MySQL database.  
Every dashboard visit fetches live data — changes in MySQL reflect instantly.

---

## Project Structure

```
queryai/
├── public/
│   └── index.html          ← Single-page app (login + dashboard)
├── config/
│   └── db.js               ← MySQL connection pool
├── controllers/
│   ├── authController.js   ← JWT login
│   ├── dashboardController.js
│   ├── inventoryController.js
│   ├── ordersController.js
│   ├── customersController.js
│   └── aiController.js     ← Claude → MySQL → results
├── middleware/
│   ├── auth.js             ← JWT verification
│   └── rateLimit.js
├── routes/
│   └── api.js              ← All API routes
├── server.js               ← Express entry point
├── database.sql            ← Your full database (schema + data)
├── vercel.json             ← Vercel deployment config
├── .env.example            ← Copy to .env, fill secrets
└── package.json
```

---

## Run Locally (5 minutes)

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment
```bash
cp .env.example .env
```
Edit `.env`:
```
ANTHROPIC_API_KEY=sk-ant-api03-YOUR_KEY_HERE
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ecommerce_analytics
DB_USER=root
DB_PASSWORD=1234
JWT_SECRET=any_long_random_string_here_min_32_chars
PORT=5000
NODE_ENV=development
```

### 3. Import database
```bash
mysql -u root -p < database.sql
```
Or open MySQL Workbench → run `database.sql`

### 4. Start server
```bash
npm run dev
```
Open: **http://localhost:5000**

**Demo login:** `demo@queryai.com` / `demo123`  
**Your login:** `alokpradhan719@gmail.com` / `demo123` (or any password ≥4 chars)

---

## Deploy to Vercel + Railway (Production)

### Why Railway for MySQL?
Vercel is serverless — it cannot connect to `localhost`. You need a cloud MySQL host.

### Step 1 — Host MySQL on Railway (free)
1. Go to [railway.app](https://railway.app) → **New Project** → **Add MySQL**
2. Once running, click the MySQL service → **Variables** tab
3. Copy: `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`
4. Open MySQL Workbench → connect to Railway host → run `database.sql` to import your data

### Step 2 — Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/alokpradhan719/queryai-analytics.git
git push -u origin main
```

### Step 3 — Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repo
3. Go to **Settings → Environment Variables** and add ALL of these:

| Key | Value |
|-----|-------|
| `ANTHROPIC_API_KEY` | Your new API key from console.anthropic.com |
| `DB_HOST` | Railway MySQL host |
| `DB_PORT` | Railway MySQL port |
| `DB_NAME` | Railway database name |
| `DB_USER` | Railway MySQL user |
| `DB_PASSWORD` | Railway MySQL password |
| `JWT_SECRET` | Any 64-char random string |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | `https://your-app.vercel.app` |

4. Click **Deploy** ✓

Your app will be live at `https://your-app.vercel.app`

---

## Real-time Database Sync

The dashboard fetches **fresh data on every view switch and every Refresh click**.  
There is no cache — every API call hits MySQL directly.

To test: add a row in MySQL → click Refresh in the dashboard → it appears immediately.

```sql
-- Example: add a new order
INSERT INTO ORDERS (customer_id, total_amount, status, order_date)
VALUES (1, 299.99, 'pending', NOW());
-- Refresh dashboard → new order appears instantly
```

---

## API Reference

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /api/auth/login | ✗ | Get JWT token |
| GET | /api/health | ✗ | Health check |
| GET | /api/dashboard/kpis | ✓ | Revenue, orders, AOV |
| GET | /api/dashboard/revenue-by-category | ✓ | Category revenue |
| GET | /api/dashboard/revenue-by-region | ✓ | Region revenue |
| GET | /api/dashboard/top-products | ✓ | Top selling products |
| GET | /api/dashboard/recent-orders | ✓ | Latest orders |
| GET | /api/inventory | ✓ | All products + stock |
| GET | /api/inventory/alerts | ✓ | Low stock alerts |
| GET | /api/orders | ✓ | All orders |
| GET | /api/orders/stats/summary | ✓ | Order statistics |
| GET | /api/customers | ✓ | All customers |
| GET | /api/customers/:id | ✓ | Customer detail |
| POST | /api/ai/query | ✓ | AI natural language query |
| GET | /api/ai/suggestions | ✓ | Suggested questions |

---

## Security

- JWT tokens expire in 24 hours
- Only SELECT queries allowed via AI (no destructive SQL)
- Rate limiting: 300 req/15min general, 25 req/min for AI
- Helmet.js security headers
- `.env` in `.gitignore` — credentials never go to GitHub
