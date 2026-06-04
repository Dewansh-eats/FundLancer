# FundLancer

FundLancer is a handy tool for freelancers and small teams to manage their work and money. It helps you track projects, manage invoices, see what you've been up to, and figure out the best prices to charge with an AI-powered calculator—all in one easy dashboard.

Here's a quick look at how it works:

### Dashboard
Get an overview of your financial health, recent activity, and quick access to core features.
![Dashboard](PriceStack_screen/dashboard.png)

### Projects
Manage all your ongoing and completed projects, tracking their status and related financial insights.
![Projects](PriceStack_screen/projects.png)

### Project Activity
Keep a detailed log of all activities and updates associated with specific projects to stay organized.
![Project Activity](PriceStack_screen/projects_activity.png)

### Calculator
Smart pricing calculator to see how much you should charge for your services. We've built an AI prototype that uses machine learning to predict the best hourly rate for freelancers based on real data.
![Calculator](PriceStack_screen/calculator.png)

### Invoices
Generate, manage, and track invoices tied to your projects to ensure you get paid on time.
![Invoices](PriceStack_screen/invoices.png)

---

## Simple Setup (macOS + Docker)

Welcome! This guide shows a non-technical setup to run FundLancer on your Mac. The easiest way is using Docker. An optional “no‑Docker” path for developers is included later.

---

## What You Get
- Frontend (website) at `http://localhost:5173`
- Backend API with docs at `http://localhost:8000/docs`
- PostgreSQL database stored locally in a Docker volume (data is kept between runs)

---

## What’s New (Dev & Deploy)
- Added `docker-compose.dev.yml` for hot‑reload development:
  - Backend runs with `--reload` and mounts `./backend`
  - New `frontend-dev` service runs Vite dev server and points to backend
  - Nginx `frontend` service is disabled during dev
- Added `docker-compose.prod.yml` for production‑like runs:
  - Enables `restart: unless-stopped` and backend healthcheck
- Fixed frontend base URL usage in `src/hooks/useCurrentUser.ts` to use the shared Axios client (`/users/me`) instead of a hardcoded host

---

## Quick Start (Recommended — Docker)

### 1) Install Docker Desktop
- Download Docker Desktop for Mac: https://www.docker.com/products/docker-desktop/
- Open Docker Desktop and keep it running (the whale icon should appear in the menu bar).

### 2) Download the project
- If you have Git: open Terminal and run:
  ```bash
  cd ~/Desktop
  git clone <your-repo-url>.git FundLancer
  cd FundLancer
  ```
- If you don’t have Git: download the project as a ZIP from your source (e.g., GitHub), unzip it, then open Terminal and `cd` into the unzipped `FundLancer` folder.

### 3) Start everything with one command
In Terminal, inside the `FundLancer` folder, run:
```bash
docker compose up --build -d
```
- The first run downloads images and can take a few minutes.
- This starts: database, backend API, and frontend website.

### 4) Open the app
- Frontend (website): http://localhost:5173
- API docs (test the backend): http://localhost:8000/docs

That’s it! You’re running FundLancer locally with Docker.

### 5) Everyday use
- Start (after the first time):
  ```bash
  docker compose up -d
  ```
- Stop:
  ```bash
  docker compose down
  ```
- See logs (helpful for issues):
  ```bash
  docker compose logs -f
  ```

### Notes
- You do NOT need to create any `.env` files for Docker. The project’s `docker-compose.yml` already provides safe development defaults.
- Your database is persisted in a local Docker volume named `db-data`.
- Optional: connect a DB app (like TablePlus or PyCharm Professional) to `localhost`, port `55432`, user `pricestack`, password `pricestack`, database `pricestack`.

---

## How It’s Wired (FYI)
- Docker starts 3 services:
  - `db` — PostgreSQL 15 (mapped to your Mac at port `55432`).
  - `backend` — FastAPI at `http://localhost:8000` (auto-generates Swagger docs at `/docs`).
  - `frontend` — React app served by Nginx at `http://localhost:5173`.
- The frontend proxies API calls to the backend via `/api` (already configured inside Docker).

---

## Troubleshooting
- Docker Desktop isn’t running
  - Open Docker Desktop and wait for it to say “Running”, then retry `docker compose up -d`.
- Port already in use (5173 or 8000)
  - Close any app using that port, or edit `docker-compose.yml` to change the mapped port and run `docker compose up -d` again.
- Reset the database (DESTRUCTIVE)
  ```bash
  docker compose down -v   # stops and deletes containers + DB volume
  docker compose up -d     # starts fresh, empty database
  ```
- Rebuild after code or dependency changes
  ```bash
  docker compose up --build -d
  ```

## Docker Compose: Dev and Prod

For faster local development with hot‑reload and for clean production‑like runs, use the new override files:

- Dev (hot‑reload backend + Vite dev server):
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.dev.yml up
  ```
  - Backend: `http://localhost:8000` (uvicorn `--reload`, mounts `./backend`)
  - Frontend (Vite): `http://localhost:8080` (`frontend-dev` service)
  - The Nginx `frontend` service from the base compose is disabled in dev.

- Prod‑like (immutable images, restarts, healthchecks):
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
  ```
  - Frontend (Nginx): `http://localhost:5173`
  - Backend: `http://localhost:8000`
  - Adds restart policies and backend healthcheck.

Tips:
- Rebuild only backend: `docker compose up -d --build backend`
- Follow logs: `docker compose logs -f backend frontend`

---

## Optional: Local (No Docker) — For Developers
You only need this if you want to run parts natively on macOS. The simplest hybrid is: run the database in Docker, run the apps locally.

### Prerequisites
- Python 3.11+
- Node.js 18+
- (Optional) Homebrew to install tools: https://brew.sh

### 1) Start the database with Docker (recommended)
```bash
docker compose up -d db
```
This gives you Postgres on your Mac at `localhost:55432` with user/password/database: `pricestack`.

### 2) Backend (FastAPI)
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```
Create `backend/.env` with:
```
DATABASE_URL=postgresql+asyncpg://pricestack:pricestack@127.0.0.1:55432/pricestack
# Auth settings for JWT (dev-safe values)
JWT_ACCESS_SECRET=devsecretchangeme
ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60
```
Start the API:
```bash
uvicorn app.main:app --reload  # http://127.0.0.1:8000
```

### 3) Frontend (Vite + React)
```bash
cd frontend
npm install
```
Create `frontend/.env` with:
```
VITE_API_URL=http://127.0.0.1:8000
```
Start the dev server:
```bash
npm run dev  # http://127.0.0.1:5173
```

---

## Project Structure (Reference)
- `backend/` — FastAPI service. Entry: `app/main.py`. Modules in `app/models`, `app/schemas`, `app/routes`, `app/crud`, `app/core`.
- `frontend/` — Vite + React + TypeScript. Entry: `src/main.tsx`; pages in `src/pages`, UI in `src/components`.

Security tip: never commit `.env` files or secrets. This repo’s Docker setup uses development-safe defaults.

---

## Need Help?
- Check logs: `docker compose logs -f`
- Restart cleanly: `docker compose down && docker compose up -d`
- Still stuck? Share the error message you see in Terminal or at `http://localhost:8000/docs`.

---

## Connecting to the Database in PyCharm

If you're using **PyCharm Professional**, you can inspect the running database like this:

1. Open `View > Tool Windows > Database`
2. Click `+` → `Data Source` → `PostgreSQL`
3. Fill out the fields:
   - **Host**: `localhost`
   - **Port**: `55432`
   - **Database**: `pricestack`
   - **User**: `pricestack`
   - **Password**: `pricestack`
4. Click `Test Connection`
   - If prompted, allow PyCharm to download the PostgreSQL driver
   - If the connection works, click OK to save the data source
5. You can now browse tables, run queries, and inspect data inside PyCharm

⚠️ Tip: If you get an error like "role does not exist", double-check that Docker is running and you used the correct credentials.
