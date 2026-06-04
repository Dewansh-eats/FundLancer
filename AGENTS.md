# Repository Guidelines

## Project Structure & Module Organization
- `backend/` — FastAPI service. Entry: `app/main.py`. Modules follow: `app/models` (SQLAlchemy), `app/schemas` (Pydantic), `app/routes` (FastAPI routers), `app/crud`, `app/core`.
- `frontend/` — Vite + React + TypeScript. App entry: `src/main.tsx`; pages in `src/pages`, UI in `src/components`.
- `backend/.env` — local config (requires `DATABASE_URL`). Do not commit secrets.
- `PriceStack/` — local Python virtualenv folder; not required to use.

## Build, Test, and Development Commands
Backend (from `backend/`):
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# Set DATABASE_URL in backend/.env first
uvicorn app.main:app --reload  # start API at http://127.0.0.1:8000
```
Frontend (from `frontend/`):
```bash
npm install
npm run dev      # start Vite dev server
npm run build    # production build
npm run preview  # preview production build
npm run lint     # ESLint
```

## Coding Style & Naming Conventions
- Python: 4‑space indent, type hints preferred. Files, functions, and variables use `snake_case`; classes use `PascalCase`. Keep routers in `app/routes/*`, schemas in `app/schemas/*`, models in `app/models/*`.
- TypeScript/React: components use `PascalCase` (e.g., `Pages/Dashboard.tsx`); utility files use `camelCase`/lowercase. `components/ui/*` follows shadcn/ui lowercase file naming. Run `npm run lint` before pushing.

## Testing Guidelines
- Current status: no formal test suites committed.
- Recommended: `pytest` for backend (fast API route tests with httpx/pytest-asyncio); `vitest` + React Testing Library for frontend. Place backend tests under `backend/tests/` and frontend tests under `frontend/src/__tests__/`.
- Aim for coverage on core routes, CRUD, and critical UI flows.

## Commit & Pull Request Guidelines
- Commit style in history is concise, imperative (e.g., "Add link model", "Create activity schema"). Follow that pattern; group related changes.
- PRs should include: clear description, rationale, steps to test, screenshots for UI, and linked issues if applicable. Keep diffs focused.

## Security & Configuration Tips
- Create `backend/.env` with `DATABASE_URL=postgresql+asyncpg://user@localhost:5432/dbname`.
- CORS is wide-open for development; restrict `allow_origins` for production.
- Never commit secrets or `.env` files.

