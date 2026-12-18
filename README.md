# CyberRisk Analytics

CyberRisk Analytics is a student portfolio project exploring how cyber underwriters review businesses. Create a synthetic company, record its dependencies and loss history, then change its security controls to see which factors drive an illustrative underwriting decision.

**Current release · Stage 1B.1** — Business profiles persist in SQLite. The five-control assessment runs in the browser. Pricing, NLP and saved assessment history are planned.

[Frontend](frontend/README.md) · [Backend and API](backend/README.md) · [Underwriting methodology](docs/underwriting-methodology.md) · [Roadmap](#development-roadmap)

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

Use **+ New business** to create a synthetic company. Enter company details, add data types and record counts, and choose **Add service** for each confirmed dependency. Enter a region for each cloud deployment and select at most one primary cloud. Leave unknown recovery or financial figures blank. Record totals for incidents and claims over the last three years, with optional notes for individual events. Tick **Active cover** to enter the limit and excess in whole pounds. Save the profile to return to its dashboard.

Open the header selector and type a company name or reference. Use the arrow keys and Enter to switch businesses. The selector fetches 20 matches per page. Hover over or activate a maturity row to see its controls and selected answers. Open **Business profile** to edit the selection and choose **Save changes**. Refresh retains the business reference in the URL. Profiles are stored locally in backend/analytics.sqlite3. Concurrent edits use the last saved version. There is no version history for profiles yet.

Each company has its own temporary answers. Only incident count and those answers affect the demo score. Revenue and cover describe exposure. The five controls contribute up to 45 points. Each incident adds five points, capped at ten. The preview divides the total by 55 and scales it to 100. The history page is an empty state and the report is an on-screen preview only.

## Verification

- In backend run `.venv/bin/python -m pytest -q` and `.venv/bin/alembic check`.
- In frontend run `npm test` and `npm run build`.
- On the original Northbridge example with one incident, open Security controls and choose All accounts for MFA. Verify the dashboard and report both change from 49 to 31 and the completed count rises from one to two. Refresh to restore sample controls.
- Create a synthetic profile, save, edit its revenue and reload. Check the updated amount in Report preview and switch to a different business to verify isolation.
- In a synthetic profile, set recovery time to 8 hours and tolerable downtime to 4. Save and open Report preview. The recovery gap should appear under Points to review without changing the score.

## Before publishing

Run `git status --short --untracked-files=all` to review the files and `git var GIT_AUTHOR_IDENT` to check which identity will appear on a local commit. Keep databases, virtual environments, credentials and generated builds out of version control. The two sample profiles are recreated by migrations. Any additional local profiles stay on your machine.

## Development roadmap

| Stage | Scope | Status |
| --- | --- | --- |
| 1A–1B | React workspace, FastAPI, SQLite and business profiles | Complete |
| 1B.1 | Service-level dependencies, recovery objectives and financial exposure with report prompts | Complete |
| 1C | Configurable Python assessment with six categories, relative frequency and severity indicators, an overall score and separate appetite rules | Next |
| 1D | Detailed questionnaire covering twelve control areas, evidence, unknown answers and follow-up questions | Planned |
| 1E | Dashboard explaining risk drivers, control effectiveness, missing information and referral reasons | Planned |
| 1F | Immutable assessment snapshots with timestamps, scoring versions, trend comparisons and PDF reports | Planned |
| 2 | Local policy NLP. Extract limits, excesses, sublimits and waiting periods with source passages. Flag explicit grants, exclusions, limited cover, potential silent cyber and uncertainty for human review. | Planned |
| 3 | Fit and evaluate Poisson frequency and Gamma severity models. Apply confirmed policy terms, estimate expected insured losses and add pricing loadings. Check authority limits. | Planned |
| 4 | Measure portfolio concentration by industry, region, cloud, MSP, identity and software. Compare aggregate limits with appetite and flag shared dependencies. | Planned |
| 5 | Simulate correlated cloud outages and ransomware with Monte Carlo scenarios. Produce loss exceedance curves, VaR and expected shortfall. | Planned |
| 6 | Compare quota share, excess of loss and aggregate stop-loss programmes on identical event sets. Show retained and ceded losses. | Planned |

Phase 2 starts with synthetic text PDFs and manually labelled examples. Keep manual entry available, measure extraction accuracy and defer comparison across policies until extraction is reliable. No paid API is required.
