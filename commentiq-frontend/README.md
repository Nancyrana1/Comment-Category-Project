# CommentIQ frontend

React + Vite + Tailwind + Recharts + Clerk.

## Setup

```powershell
npm install
```

Create `.env` (or `.env.local`):

```text
VITE_API_URL=http://127.0.0.1:8000
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

`main.jsx` requires `VITE_CLERK_PUBLISHABLE_KEY`. The backend URL defaults to
`http://127.0.0.1:8000` when `VITE_API_URL` is unset.

## Run

```powershell
npm run dev
npm run lint
npm run build
```

## Routes

| Path | Page |
|---|---|
| `/` | Landing page with an anonymous preview analysis |
| `/dashboard` | Signed-in personal space: analyze, saved videos, identity and sentiment charts |
| `/login`, `/signup` | Clerk auth (redirects to `/dashboard`) |
| `/docs` | Usage, model and label reference |

## Data flow

`src/lib/api.js` calls the FastAPI backend and sends the Clerk session token
(`Authorization: Bearer ...`) plus development headers. Signed-in analyses are
saved by the backend; the landing page preview is not saved.

`src/lib/identity.js` holds the shared identity dimensions, display labels,
model names and sentiment colours used by the dashboard components.
