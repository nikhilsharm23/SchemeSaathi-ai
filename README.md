# SchemeSaathi AI

A local government scheme guidance app for people in Uttar Pradesh. It is not a government service. Final eligibility is decided by the concerned government department.

## Features

Bilingual profile and discovery, deterministic preliminary checks, source citations, document checklists, saved schemes, and local chat retrieval.

## Architecture

Next.js → FastAPI → orchestrator → finder / verifier / eligibility / document / language agents → local retrieval and JSON repository.

## Setup

### Windows quick start

From the project directory, install dependencies once and start both servers.

```powershell
.\setup.ps1
.\start.ps1
```

Open http://localhost:3000 after the launcher reports readiness. Keep the PowerShell window open while using the app. Press Ctrl+C to stop both servers. If a server fails to start, check the latest run folder in `logs` and make sure ports 3000 and 8000 are available.

The profile is saved to the local backend and linked to this browser's session. Save your profile to see personalized suggestions. Each card opens the relevant official application portal. The catalog covers selected education scholarships, PM-KISAN and PMEGP for UP residents. Suggestions are preliminary and may require further checks on the government portal.

### Separate servers

From the project directory, in separate terminals

```sh
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

On Windows PowerShell activate with `.venv\Scripts\Activate.ps1`.

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. No environment file is required.

## Environment

| Variable | Purpose | Required |
| --- | --- | --- |
| ADMIN_API_KEY | Enables PDF ingestion | Optional |
| LLM_API_KEY | Optional language model key | Optional |
| LLM_BASE_URL | OpenAI-compatible API base URL | Optional |
| LLM_MODEL | Model identifier | Optional |
| STORAGE_BACKEND | `json` for local files or `postgres` for PostgreSQL | Optional locally |
| DATABASE_URL | PostgreSQL connection string for hosted storage | Required for PostgreSQL |
| API_INTERNAL_URL | Backend URL used by the Next.js proxy, defaults to http://127.0.0.1:8000 | Optional |

The backend reads simple `KEY=value` entries from `backend/.env` on startup. Copy `backend/.env.example` to `backend/.env` if needed. Process environment values take precedence. Restart the backend after editing. Next.js reads its own `frontend/.env.local`.

### Online storage

Create a PostgreSQL database with your hosting provider and copy its connection
string. In the backend hosting environment set `STORAGE_BACKEND=postgres` and
`DATABASE_URL` to that string. Keep the connection string in the backend's
environment settings. The app creates the `session_data` table on first use.
The database account needs permission to create and use that table.

Install `backend/requirements.txt` and restart the backend. Set
`API_INTERNAL_URL` to the hosted backend URL before building the frontend.
Without a database URL, the app defaults to local JSON files. For hosting,
explicitly set `STORAGE_BACKEND=postgres` so a missing URL stops startup.
Connection errors are reported instead of silently switching to local files.

Existing local files can be copied without overwriting existing database rows.
With the database URL configured, run from `backend`:

```powershell
.\.venv\Scripts\python.exe -m app.database.import_local
.\.venv\Scripts\python.exe -m app.database.import_local --apply
```

The first command only counts and validates files. Browser sessions and profile
IDs are stored per website origin, so moving to a new domain does not
automatically restore a local browser's profile. Account-based recovery is not
implemented. For an optional PostgreSQL integration test, set
`TEST_DATABASE_URL` to a dedicated test database and run `pytest`.

Government listings and portal links need an internet connection and do not require an API key. The optional LLM settings enable model-generated assistant replies when a compatible base URL, model and key are all provided. Without them, the assistant uses local answers.

Successful public feed results are cached in `backend/data/public_feed_cache`. If a source later fails, the Opportunities page can show a dated cached copy and its source status. Check the official notice for current deadlines.

The browser calls the frontend's `/backend-api` path. If the backend runs on a different host or port, set `API_INTERNAL_URL` before starting or building Next.js.

## Deploy on Vercel

Import this repository into Vercel and set **Root Directory** to
`schemesaathi-ai/frontend`. Vercel uses the included `vercel.json`, installs
with `npm ci`, and builds with `npm run build`.

The frontend needs the FastAPI backend at runtime. Deploy `schemesaathi-ai/backend`
to a Python ASGI host (for example, Render or Railway) with start command
`uvicorn app.main:app --host 0.0.0.0 --port $PORT`, and set
`STORAGE_BACKEND=postgres` plus `DATABASE_URL` there for persistent hosted data.
In Vercel Project Settings → Environment Variables, set `API_INTERNAL_URL` to
the backend's public base URL (for example `https://your-api.example.com`,
without `/api`). Redeploy after adding or changing the variable. The Vercel
deployment serves the frontend; API requests are proxied to that backend.

## Tests

Run `cd backend && pytest`. Run `cd frontend && npm run build` for the production build.

For a local HTTP smoke test, stop the app, build the frontend, then run
`backend\.venv\Scripts\python.exe scripts\smoke_local.py` from the project root.
This starts temporary servers on ports 3000 and 8000 and uses temporary profile
storage. Add `--live-feeds` to also report the government source connection
statuses. Browser interactions and external portal availability still require
separate verification.

## PDF ingestion

Install PyMuPDF with `pip install pymupdf`. Place PDFs in backend/data/documents, optionally add a matching filename.meta.json with scheme_id, source_url matching the scheme's official_url, and last_verified_at after independently verifying the PDF, set ADMIN_API_KEY and POST /api/documents/ingest with X-Admin-Key. PDF chunks without matching metadata remain unverified and are excluded from answers.

## Data verification

TODO_VERIFY marks information requiring confirmation. Review current official government guidelines for each scheme, then update rules, documents, department, URL and the verification date in backend/data/schemes_seed.json. Mark verified only after checking every field.

## Manual test checklist

Check unsupported states, unknown questions, Hindi and English input, pending badges, sensitive requests, and missing or outdated source dates.

## Demo flow

Select Hindi, enter a UP undergraduate profile with income below ₹2 lakh, explore recommendations, check rules, open the checklist and official link, save a scheme and visit the dashboard.

## Limitations

The catalog covers selected schemes for UP residents. Other states and purposes are not yet supported. Local keyword retrieval has limited Hindi matching. Scheme rules and document lists require confirmation on the official portals, especially renewals and category-specific conditions. Anonymous sessions have no account recovery. JSON storage is intended for a single local process. Use PostgreSQL for hosted storage. Application steps are generic and should be confirmed on the portal.

## License

MIT. See LICENSE.

## Government portal refresh

### Jobs and scheme opportunities

Open **Student jobs** from the navigation or home page. Select the highest
completed qualification and optionally a subject. The page uses UPSC exam
notifications, UPSC recruitment advertisements and UPPSC listings. It shows
official notice and application portal links, dates when available, and a
separate group for notices requiring qualification review. Publication dates
are limited to 90 days when supplied by the source. Listings with unknown
deadlines require checking the notice. Matches are preliminary and do not
confirm age, subject or other eligibility conditions. SSC, railway and NCS links
are provided for direct browsing.

Student jobs also reads the public [Sarkari Result Latest Jobs](https://www.sarkariresult.com/latestjob/)
listing as a third-party source. Use **Find organization links** on a listing
to look for its application, notification or organization website. Some
listings contain only an organization website. Dates and qualifications from
this source need confirmation in the recruiting organization's notice.

Open **Opportunities** in the navigation. Save your profile and expand the job qualifications section to add your highest completed qualification and subject. The page ranks broad education matches and lets you browse without the profile filter.

The backend reads public UPSC examination and recruitment listings, UPPSC notifications, myScheme directory pages and the PIB press-release RSS feed. It checks sources every 15 minutes while the page is open and supports a manual refresh. Profile details stay in the local app and are not sent to these portals. The page shows source availability and links to the original notices.

Job details can include text extracted from official PDF notices using `pypdf`. Run `python -m pip install -r backend/requirements.txt` from the project root using your backend environment after updating. PDF extraction is limited to 100 pages and does not perform OCR. Open the official notice for the complete document.

Directory pages and public sites may change or require JavaScript. The app only displays entries it can read from those pages. It does not guarantee complete national coverage or verified eligibility. Scheme topic matches and job education hints are preliminary. Check age cutoffs, subject requirements, deadlines and other conditions in the official notice. Links to additional recruitment portals are available on the page.
The Schemes page can check the public National Scholarship Portal listing. The check sends no profile information. It reports which supported central schemes appear in the listing and the time checked. Rules are curated from official guidance and require review when guidelines change. UP state schemes remain pending verification.

