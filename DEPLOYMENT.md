# Deployment Guide: Vercel & Netlify

This guide explains how to deploy **IT Prep BD** to **Vercel** and **Netlify** with zero configuration headaches.

---

## 🏗️ Architecture Overview

The project is split into two cleanly separated layers:
1. **Frontend (Vite + React SPA)**: Deploys to **Vercel** or **Netlify** (free tiers supported).
2. **Backend (Node.js + Express REST API)**: Deploys to **Render**, **Railway**, **Fly.io**, **Heroku**, or any Linux VPS / Docker container.

> **Why separate?** Vercel and Netlify are specialized for static & edge frontend apps. Deploying your frontend there and your backend to Render/Railway ensures your mobile apps (Flutter, React Native, iOS, Android) and web frontend can talk to the same live API.

---

## ⚡ Option 1: Deploying to Vercel

The repository already includes `vercel.json` configured for single-page application routing.

### Method A: Deploying Frontend & Backend Separately on Vercel (Two Projects, One Repo)

You can deploy **both Frontend and Backend as two separate projects on Vercel** from this exact same GitHub repository:

#### Step 1: Deploy Backend to Vercel (First Project)
1. On [vercel.com](https://vercel.com), click **"Add New Project"** and select your GitHub repository.
2. In the project setup screen:
   - **Project Name**: e.g. `itprepbd-backend`
   - **Root Directory**: Click *Edit* and select **`backend`**
   - **Framework Preset**: Select **`Other`**
   - Leave Build Command and Output Directory default (our `backend/vercel.json` and `backend/api/index.ts` automatically configure serverless functions).
3. Under **Environment Variables**, add:
   - `JWT_SECRET`: `your-random-secret-key-at-least-32-chars`
   - `MONGODB_URI`: Your MongoDB Atlas URI (e.g. `mongodb+srv://...`)
4. Click **Deploy**.
5. Once deployed, copy your backend URL (e.g. `https://itprepbd-backend.vercel.app`).
   - Test it by opening `https://itprepbd-backend.vercel.app/api/health` in your browser.

#### Step 2: Deploy Frontend to Vercel (Second Project)
1. On [vercel.com](https://vercel.com), click **"Add New Project"** and select the **same** GitHub repository again.
2. In the project setup screen:
   - **Project Name**: e.g. `itprepbd-frontend`
   - **Root Directory**: Click *Edit* and select **`frontend`** (or `./`)
   - **Framework Preset**: Select **`Vite`**
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Under **Environment Variables**, add:
   - `VITE_API_BASE_URL`: Paste your backend URL from Step 1 (`https://itprepbd-backend.vercel.app`)
4. Click **Deploy**.
5. Your frontend is now live at e.g. `https://itprepbd-frontend.vercel.app` and communicates directly with your separate backend API!

---

## 🌐 Option 2: Deploying to Netlify

The repository includes `netlify.toml` and `public/_redirects` to ensure SPA routes (e.g., `/practice`, `/exam`) work seamlessly without 404 errors on page refresh.

### Method A: Deploy via GitHub (Recommended)
1. Push your repository to GitHub.
2. Go to [netlify.com](https://netlify.com) and click **"Add new site"** > **"Import an existing project"**.
3. Choose your GitHub repository.
4. Configure Build Settings:
   - **Base directory**: `frontend` (or leave empty if deploying root)
   - **Build command**: `npm run build`
   - **Publish directory**: `dist` (or `frontend/dist`)
5. In **Site configuration > Environment variables**, add:
   - `VITE_API_BASE_URL`: `https://your-backend-url.com`
6. Click **Deploy itprepbd**. Your site will be live instantly with automated SSL.

### Method B: Deploy via Netlify CLI
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login and deploy
cd frontend
netlify deploy --build

# For production deployment:
netlify deploy --build --prod
```

---

## 🖥️ Deploying the Backend (So Features & Database Work Live)

Your backend is located in `/backend` with its own `package.json`, `server.ts`, and `Dockerfile`.

### Quickest Free Backend Host: Render.com
1. Go to [render.com](https://render.com) and click **New Web Service**.
2. Connect your GitHub repository.
3. Configure settings:
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add Environment Variables:
   - `PORT`: `5000`
   - `JWT_SECRET`: `your-strong-random-secret-key`
   - `MONGODB_URI`: (Optional) Your MongoDB Atlas connection string. If omitted, the server uses the built-in persistent database file.
5. Click **Create Web Service**. Render gives you a free HTTPS URL:
   `https://itprepbd-backend.onrender.com`
6. Take that URL and put it into your Vercel or Netlify frontend setting:
   `VITE_API_BASE_URL = https://itprepbd-backend.onrender.com`

---

## 📱 Mobile App Connection

Once your backend is live on Render or any server, your mobile apps (Flutter, React Native, Kotlin, Swift) can connect directly to:
```
BASE_URL = https://itprepbd-backend.onrender.com
```
All endpoints (`/api/auth/signin`, `/api/questions`, `/api/exams/submit`, etc.) have CORS enabled and accept standard `Authorization: Bearer <token>` JWT headers.
