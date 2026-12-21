# CyberRisk Analytics

CyberRisk Analytics is a student portfolio project exploring how cyber underwriters review businesses. Create a synthetic company, record its dependencies and loss history, then change its security controls to see which factors drive an illustrative underwriting decision.

**Current release · Stage 1F** — Business profiles and editable twelve-control questionnaires persist in SQLite. FastAPI calculates six risk categories and explains each recommendation. Archive dated assessments, compare changes and download PDF reports. Pricing and policy wording analysis are planned.

[Frontend](frontend/README.md) · [Backend and API](backend/README.md) · [Underwriting methodology](docs/underwriting-methodology.md) · [Roadmap](#development-roadmap)

> Local, single-user demonstration. Use synthetic data only. There is no authentication. Scores have not been validated against commercial claims and do not constitute an offer of insurance.

## Try a two-minute assessment

1. Select the original **Northbridge Tools Ltd** profile. With one incident and the sample answers, the dashboard shows **52/100 · Moderate · Refer**.
2. In **Security controls**, change multi-factor authentication from **Partial** to **Implemented**. The score falls to **46/100 · Moderate**.
3. Open the report. The score still exceeds the referral threshold. Set backups to Implemented and unresolved incidents to No. The score falls to **35/100 · Low**, but two unknown controls still require review. Confirming one of them as Implemented clears the remaining referral in this example.

## Explore the dashboard

The three largest individual contributors appear beside the decision. Switch to **Missing information** to see evidence requests or **Actions** to review recommended improvements. Expand a row under **Risk breakdown** to see its inputs, weighted points and separate frequency and severity weights.

With the original Northbridge answers, open **What if controls improve?** and select MFA and protected backups. The preview falls from 52 to 35. Two unknown controls and unconfirmed incident closure still trigger referral. **Reset preview** clears the assumptions. The questionnaire, saved draft and report keep their original values.

## Save and compare assessments

1. Open **Report preview**. **Download draft PDF** generates a local A4 report without saving history. **Save assessment** adds a permanent snapshot, including any questionnaire edits currently on screen. Each save creates a new record.
2. To keep working from the same answers after a refresh, also use **Save draft** in Security controls. Saving an assessment leaves that editable draft unchanged.
3. Change a control, return to Report preview and save a second assessment. **Assessment history** opens with the newest record compared to its predecessor. Select a bar or choose any saved record from the dropdown. The comparison dropdown only offers earlier records.
4. Expand **Control changes** or **View saved report**. **Download saved PDF** retrieves the original document. What-if selections never enter the archive.

The chart displays the latest twelve saves in order, with equal spacing regardless of elapsed time. Timestamps are UTC. Reports include synthetic business information and evidence notes. The bundled PDF fonts cover common Western European text. Other scripts and emoji may not render correctly. All history lives in the local SQLite file, which grows with each archived PDF. Back it up to retain records.

## How the parts connect

React sends the selected company's reference and current answers to FastAPI. The API loads the saved profile from SQLite and passes both inputs to the [Python engine](backend/app/assessment.py). The dashboard, control page and report share one result. The [versioned configuration](backend/config/scoring_v1.json) supplies the weights and review thresholds. See the [worked methodology](docs/underwriting-methodology.md) for assumptions and limitations.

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

### Launch from VS Code

After the initial setup, open the project root in VS Code. Select **Run and Debug → CyberRisk Analytics** and press **F5** (or **fn + F5** on Mac). VS Code runs the database migrations and starts FastAPI and Vite before opening Chrome. The servers stay running after debugging stops. To stop them, use **Tasks: Terminate Task** in the Command Palette and select each CyberRisk task. If a server is already running, the task reuses it.

## Working with profiles

Use **+ New business** to create a synthetic company. Enter company details, add data types and record counts, and choose **Add service** for each confirmed dependency. Enter a region for each cloud deployment and select at most one primary cloud. Leave unknown recovery or financial figures blank. Record totals for incidents and claims over the last three years, with optional notes for individual events. Tick **Active cover** to enter the limit and excess in whole pounds. Save the profile to return to its dashboard.

Open the header selector and type a company name or reference. Use the arrow keys and Enter to switch businesses. The selector fetches 20 matches per page. Hover over or activate a maturity row to see its controls and selected answers. Open **Business profile** to edit the selection and choose **Save changes**. Refresh retains the business reference in the URL. Profiles are stored locally in backend/analytics.sqlite3. Concurrent edits use the last saved version. Each archived assessment retains its own copy of the profile.

In **Security controls**, choose an implementation status and expand the follow-up for evidence prompts and optional notes. Known answers include Partial and Absent. Maturity counts only Implemented. Select **Save draft** to persist answers and notes for the selected company. Reload restores its last saved draft. Without a draft Northbridge starts with synthetic answers and other companies start with Unknown. Saving replaces the previous draft.

## Verification

- In backend run `.venv/bin/python -m pytest -q` and `.venv/bin/alembic check`.
- In frontend run `npm test` and `npm run build`.
- On the original Northbridge example with one incident, open Security controls and choose Implemented for MFA. Verify the dashboard and report both change from 52 to 46 and the fully implemented count rises from two to three.
- Create a synthetic profile, save, edit its revenue and reload. Check the updated amount in Report preview and switch to a different business to verify isolation.
- In a synthetic profile, set recovery time to 8 hours and tolerable downtime to 4. Save and open Report preview. The recovery gap should appear in the assessment reasons and contribute to business resilience risk.

## Before publishing

Run `git status --short --untracked-files=all` to review the files and `git var GIT_AUTHOR_IDENT` to check which identity will appear on a local commit. Keep databases, virtual environments, credentials and generated builds out of version control. The two sample profiles are recreated by migrations. Any additional local profiles stay on your machine.

## Development roadmap

| Stage | Scope | Status |
| --- | --- | --- |
| 1A–1B | React workspace, FastAPI, SQLite and business profiles | Complete |
| 1B.1 | Service-level dependencies, recovery objectives and financial exposure with report prompts | Complete |
| 1C | Configurable Python assessment with six categories, relative frequency and severity indicators, an overall score and separate appetite rules | Complete |
| 1D | Detailed questionnaire covering twelve control areas, evidence, unknown answers and follow-up questions | Complete |
| 1E | Dashboard explaining risk drivers, control effectiveness, missing information and referral reasons | Complete |
| 1F | Immutable assessment snapshots with timestamps, scoring versions, trend comparisons and PDF reports | Complete |
| 2 | Local policy NLP. Extract limits, excesses, sublimits and waiting periods with source passages. Flag explicit grants, exclusions, limited cover, potential silent cyber and uncertainty for human review. | Next |
| 3 | Fit and evaluate Poisson frequency and Gamma severity models. Apply confirmed policy terms, estimate expected insured losses and add pricing loadings. Check authority limits. | Planned |
| 4 | Measure portfolio concentration by industry, region, cloud, MSP, identity and software. Compare aggregate limits with appetite and flag shared dependencies. | Planned |
| 5 | Simulate correlated cloud outages and ransomware with Monte Carlo scenarios. Produce loss exceedance curves, VaR and expected shortfall. | Planned |
| 6 | Compare quota share, excess of loss and aggregate stop-loss programmes on identical event sets. Show retained and ceded losses. | Planned |

Phase 2 starts with synthetic text PDFs and manually labelled examples. Keep manual entry available, measure extraction accuracy and defer comparison across policies until extraction is reliable. No paid API is required.
