# Job Application Tracker

A local-only job application tracker: React/TypeScript frontend, Python/FastAPI backend, SQLite database. Runs as two local dev servers on your own machine.

## Requirements

- Python 3.10+
- Node.js 20.19+ (or 22.12+) and npm

## Backend setup

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Frontend setup

```powershell
cd frontend
npm install
```

## Running the app (development)

Both servers need to be running at the same time, in two separate terminals.

**Backend** (from `backend/`, with the venv activated):

```powershell
python -m app.main
```

Runs at `http://127.0.0.1:8000`. Interactive API docs at `http://127.0.0.1:8000/docs`.

**Frontend** (from `frontend/`):

```powershell
npm run dev
```

Runs at `http://localhost:5173` — open this in your browser to use the app. Use this mode whenever you're actively changing frontend code; it gives you hot-reload on save.

## Configuration (optional)

Both apps have a `.env.example` file (`backend/.env.example`, `frontend/.env.example`) documenting settings you can override, such as the database location and API URL. Copy either to `.env` in the same folder to customize; defaults work out of the box without doing this.

## Running without the dev servers (single process)

For everyday use — once you're done making frontend changes — you don't need two separate dev servers or the frontend/backend CORS setup. You can build the frontend once and have the backend serve it directly, as a single process on one port.

```powershell
cd frontend
npm run build
```

This produces `frontend/dist/`. The next time you start the backend (`python -m app.main` from `backend/`, venv activated), it detects `frontend/dist/` and serves the app directly at `http://127.0.0.1:8000` — no separate frontend server needed.

**This is a separate mode, not something you run alongside `npm run dev`.** The backend's static files and the Vite dev server are two independent servers on different ports (`:8000` vs `:5173`); running both isn't harmful, but they'd be serving two different versions of the frontend at once — the backend always shows whatever `dist/` contained at the last build, while Vite always shows your current source live. To avoid confusing yourself about which one you're looking at, pick one mode per session:

- **Developing**: backend (for the API) + `npm run dev`, browse `:5173`.
- **Just using the app**: build once, run only the backend, browse `:8000`.

Notes:
- The backend only checks whether `frontend/dist/` exists once, at startup — if this is the *first* build (the folder didn't exist before), restart the backend afterward so it picks up the new mount.
- If you go back to frontend development afterward, `npm run dev` still works as before.
