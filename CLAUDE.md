# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

A local-only, single-user job application tracker. React/TypeScript frontend talking to a Python/FastAPI backend over a JSON REST API, with SQLite for storage. This app is never deployed/hosted — it always runs as two local dev processes on one machine, so there is no auth, no multi-tenancy, and no production deployment setup.

## Commands

### Backend (`backend/`)

```powershell
cd backend
python -m venv venv                # first time only
.\venv\Scripts\Activate.ps1        # every new terminal session
pip install -r requirements.txt    # first time / after requirements.txt changes
python -m app.main                 # run the dev server with reload (http://127.0.0.1:8000)
```

`python -m app.main` is equivalent to `uvicorn app.main:app --reload`; the `if __name__ == "__main__"` block in `app/main.py` exists specifically so the server can be started/debugged directly from an IDE. Interactive API docs (and the fastest way to exercise endpoints without the frontend) are served at `/docs`.

There is no automated test suite for the backend yet — verification is done manually through the `/docs` Swagger UI.

### Frontend (`frontend/`)

```powershell
cd frontend
npm install       # first time / after package.json changes
npm run dev       # dev server with HMR (http://localhost:5173)
npm run build     # tsc -b (typecheck) then vite build
npm run lint      # oxlint
```

There is no automated test suite for the frontend yet.

Both dev servers must be running simultaneously for the app to work end-to-end.

## Configuration

Both apps read overrides from a local `.env` file that is gitignored; `.env.example` in each folder documents the available keys and is the template to copy from.

- **Backend** (`backend/app/config.py`, `pydantic-settings`): `DATABASE_URL` (SQLAlchemy URL, defaults to a SQLite file at `backend/applications.db`) and `CORS_ALLOWED_ORIGINS` (JSON array, defaults to `["http://localhost:5173"]`). Copy `backend/.env.example` to `backend/.env` to override.
- **Frontend** (`frontend/src/api/applications.ts`, Vite env vars): `VITE_API_BASE_URL` (defaults to `http://127.0.0.1:8000`). Copy `frontend/.env.example` to `frontend/.env` to override.

## Architecture

### Backend (`backend/app/`)

Layered FastAPI structure — each file has one job, and requests flow through them in order:

- `main.py` — creates the `FastAPI` app, registers `CORSMiddleware` (origins from config), calls `Base.metadata.create_all()` to create tables on startup, mounts the router.
- `routers/applications.py` — HTTP layer only (path/status codes, 404 handling). Delegates all DB work to `crud.py`.
- `crud.py` — the only layer that touches `db: Session` directly (queries, add/commit/refresh).
- `schemas.py` — Pydantic request/response models. Deliberately split into `ApplicationCreate` (client → server on POST, excludes server-generated fields), `ApplicationUpdate` (all fields `Optional`, powers true partial updates via `model_dump(exclude_unset=True)` in `crud.update_application`), and `ApplicationRead` (server → client, adds `id`/`created_at`/`updated_at`, uses `from_attributes=True` to build from ORM objects).
- `models.py` — the single SQLAlchemy model, `Application`.
- `database.py` — engine/session setup. A `connect` event listener runs `PRAGMA foreign_keys=ON` and `PRAGMA busy_timeout=5000` on every new SQLite connection (SQLite doesn't enforce FKs by default, and the busy timeout avoids "database is locked" errors on rare overlapping writes). `check_same_thread=False` is required because Starlette dispatches sync route handlers across a thread pool, so a pooled connection can be reused by a different thread than the one that created it.
- `config.py` — the `Settings` class (see Configuration above); import `settings` from here rather than reading env vars directly elsewhere.

### Data model

`Application` is the only table. Its `status` field (`app/schemas.py::ApplicationStatus`) includes `Interested` — a job found but not yet applied to — which is why `date_applied` is nullable (there's no application date until you've actually applied). `date_posted` (when the company posted the listing) and `date_applied` (when you submitted) are separate optional fields; `created_at` (row insertion) and `updated_at` (last edit) are separate auto-managed timestamps, kept distinct so `updated_at` reliably reflects "what changed most recently" independent of `date_applied`.

The schema is intentionally structured so a future `Event` table (interviews, follow-ups) can add an `application_id` foreign key against `Application.id` without a rework — this doesn't exist yet.

### Frontend (`frontend/src/`)

- `types.ts` — TypeScript types hand-mirrored from the backend's Pydantic schemas (`Application`, `ApplicationCreate`, `ApplicationUpdate`, `ApplicationStatus`). There is no codegen — if a backend schema field changes, update this file manually.
- `api/applications.ts` — thin `fetch` wrappers for the five CRUD endpoints, all reading the backend base URL from `VITE_API_BASE_URL`.
- `App.tsx` — owns all top-level state (the applications list, which application is being edited, form-open/closed) and passes data/callbacks down. Fetches the list once on mount and re-fetches after every create/update/delete rather than mutating local state optimistically.
- `components/ApplicationList.tsx` / `components/ApplicationForm.tsx` — presentational; take data and callbacks as props, hold no fetch logic of their own.

Styling is Tailwind CSS v4 via the `@tailwindcss/vite` plugin (registered in `vite.config.ts`); there is no `tailwind.config.js` — v4 is configured via the `@import "tailwindcss";` in `src/index.css` and plugin defaults.

### Cross-origin setup

The frontend (`localhost:5173`) and backend (`127.0.0.1:8000`) are different origins, so the backend's CORS middleware must allow the frontend's origin — see `CORS_ALLOWED_ORIGINS` in Configuration above. If the frontend dev server ever runs on a different port, this needs to be updated too.
