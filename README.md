# CyberRisk Analytics

CyberRisk Analytics is a student portfolio project exploring how cyber underwriters review businesses. Create a synthetic company, record its dependencies and loss history, then change its security controls to see which factors drive an illustrative underwriting decision.

**Current release · Stage 1B** — Business profiles persist in SQLite. The five-control assessment runs in the browser. Pricing, NLP and saved assessment history are planned.

[Frontend](frontend/README.md) · [Backend and API](backend/README.md) · [Roadmap](#development-roadmap)

> Local, single-user demonstration. Use synthetic data only. There is no authentication. Scores have not been validated against commercial claims and do not constitute an offer of insurance.

## Try a two-minute assessment

1. Select **Northbridge Tools Ltd** with its original one incident and default controls. The dashboard shows **49/100 · Moderate**.
2. In **Security controls**, change multi-factor authentication from **Limited rollout** to **All accounts**. The score falls to **31/100 · Low**.
3. Open **Report preview**. The MFA recommendation has disappeared. Immutable backups are now the largest outstanding control gap.
4. Refresh to restore the sample answers. Edits saved in **Business profile** survive a refresh.

## How the parts connect

```mermaid
flowchart LR
    Form[React profile form] -->|POST or PUT| API[FastAPI and Pydantic]
    API -->|SQLAlchemy| DB[(SQLite)]
    DB -->|Saved profiles via API| UI[React workspace]
    UI -->|Incident count| Preview[TypeScript preview]
    Answers[Temporary control answers] --> Preview
    Preview --> Dashboard
    Preview --> Report[Report preview]
```

## Start locally

Tested with Python 3.13 and Node 24. In the first terminal, from the project root, run the following. Use a Python 3.13 executable available on your machine.

```sh
cd backend
python3.13 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --port 8010
```

In a second terminal from the project root run

```sh
cd frontend
npm ci --cache .npm-cache
npm run dev
```

Open http://127.0.0.1:5173/ and http://127.0.0.1:8010/docs. On subsequent starts run the migration and server commands in the backend and npm run dev in the frontend. Stop each with Ctrl+C. No keys or environment variables are required.

## Working with profiles

Use **+ New business** to create a synthetic company. Enter company details, add data types and record counts, and select cloud providers and list critical services separated by commas. Record totals for incidents and claims over the last three years, with optional notes for individual events. Tick **Active cover** to enter the limit and excess in whole pounds. Save the profile to return to its dashboard.

Open the header selector and type a company name or reference. Use the arrow keys and Enter to switch businesses. The selector fetches 20 matches per page. Hover over or activate a maturity row to see its controls and selected answers. Open **Business profile** to edit the selection and choose **Save changes**. Refresh retains the business reference in the URL. Profiles are stored locally in backend/analytics.sqlite3. Concurrent edits use the last saved version. There is no version history for profiles yet.

Each company has its own temporary answers. Only incident count and those answers affect the demo score. Revenue and cover describe exposure. The five controls contribute up to 45 points. Each incident adds five points, capped at ten. The preview divides the total by 55 and scales it to 100. The history page is an empty state and the report is an on-screen preview only.

## Verification

- In backend run `.venv/bin/python -m pytest -q` and `.venv/bin/alembic check`.
- In frontend run `npm test` and `npm run build`.
- On the original Northbridge example with one incident, open Security controls and choose All accounts for MFA. Verify the dashboard and report both change from 49 to 31 and the completed count rises from one to two. Refresh to restore sample controls.
- Create a synthetic profile, save, edit its revenue and reload. Check the updated amount in Report preview and switch to a different business to verify isolation.

## Before publishing

Run `git status --short --untracked-files=all` to review the files and `git var GIT_AUTHOR_IDENT` to check which identity will appear on a local commit. Keep databases, virtual environments, credentials and generated builds out of version control. The two sample profiles are recreated by migrations. Any additional local profiles stay on your machine.

## Development roadmap

| Phase | Module | Planned outcome |
| --- | --- | --- |
| 1 | Cyber risk assessment | Assess a business and preserve an explainable history of its risk. |
| 2 | Policy wording analysis (NLP) | Extract limits, excesses, sublimits and waiting periods locally. Show source passages and page references for human review. |
| 3 | Underwriting and pricing | Combine the assessment with confirmed policy terms to model insured losses and calculate an illustrative premium. |
| 4 | Portfolio and exposure management | Aggregate policies and identify concentrations by industry and shared technology provider. |
| 5 | Cyber catastrophe modelling | Simulate correlated events and estimate the distribution of portfolio losses. |
| 6 | Reinsurance modelling | Apply alternative reinsurance programmes to the same simulated losses and compare retained and ceded amounts. |

Phase 2 will start with text-based PDFs and synthetic examples. Measure extraction accuracy against manually labelled terms. Keep manual entry available so pricing can proceed without a document or when a clause is ambiguous. Defer broader clause classification and policy comparison until the initial extraction workflow is reliable. No paid API is required.
