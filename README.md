# 🔌 CHUNK 2: Backend API — Deployment Guide

## Local Testing (Optional)

```bash
cd chunk2-backend
npm install
cp .env.example .env
# Edit .env → paste your Supabase DATABASE_URL
node seed-admin.js
npm start
```

Test: open http://localhost:5000 — you should see `{"status":"ok"}`

---

## Deploy to Render (Free, 24/7)

### Step 1: Push to GitHub

1. Go to **https://github.com** → click **"+"** → **"New repository"**
2. Name it `examforge-backend`, keep it **Public**, click **Create**
3. On your computer (or use GitHub's web upload):

```bash
cd chunk2-backend
git init
git add .
git commit -m "ExamForge backend"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/examforge-backend.git
git push -u origin main
```

Or just **drag and drop** all files into GitHub's web interface.

### Step 2: Deploy on Render

1. Go to **https://render.com** → sign up with GitHub
2. Click **"New +"** → **"Web Service"**
3. Connect your **examforge-backend** repository
4. Configure:
   - **Name:** `examforge-api`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
5. Click **"Advanced"** → **"Add Environment Variable"** and add these:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Your Supabase connection string |
| `JWT_SECRET` | Any random string like `myapp-secret-xyz-2026` |
| `FRONTEND_URL` | `*` (update later with your Netlify URL) |

6. Click **"Deploy Web Service"**
7. Wait 2-3 minutes — you'll get a URL like: `https://examforge-api.onrender.com`

### Step 3: Create Admin User

After deployment, open your browser and run this in the console or use curl:

```bash
curl -X POST https://examforge-api.onrender.com/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@exam.com","password":"admin123"}'
```

Then update the role in Supabase SQL Editor:
```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@exam.com';
```

### Step 4: Test Your API

Open in browser: `https://examforge-api.onrender.com/api/health`

Should return: `{"status":"ok","timestamp":"..."}`

---

## ✅ Backend is live! Copy your Render URL — you'll need it for Chunk 3 (Frontend).

**Your API base URL:** `https://examforge-api.onrender.com`

### API Endpoints Reference:
- `POST /api/register` — Register student
- `POST /api/login` — Login
- `GET  /api/tests` — List tests (auth required)
- `GET  /api/tests/:id` — Get test questions (auth required)
- `POST /api/tests` — Create test (admin only)
- `POST /api/submit` — Submit answers (auth required)
- `GET  /api/results` — User's results (auth required)
- `GET  /api/result/:id` — Single result (auth required)

> ⚠️ **Note:** Render free tier sleeps after 15 min of inactivity. First request after sleep takes ~30 seconds. This is normal for free hosting.
