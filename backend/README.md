# Backend · FastAPI and SQLite

[Project home](../README.md) · [Frontend](../frontend/README.md)

Run from this directory after the [initial installation](../README.md#start-locally).

```sh
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --reload --port 8010
```

Explore the [interactive API documentation](http://127.0.0.1:8010/docs). The development server listens on loopback. Keep it local and use fictional data.

## Request lifecycle

1. [main.py](app/main.py) creates the application, registers routes and handles database errors.
2. [schemas.py](app/schemas.py) describes accepted inputs and returned JSON. Pydantic rejects extra fields, blank labels and invalid counts. The limits keep integers safe when read by JavaScript.
3. [profiles.py](app/profiles.py) fetches or updates rows. A transaction commits a successful change or rolls it back on failure.
4. [database.py](app/database.py) maps Python objects to tables in `analytics.sqlite3`. Data holdings, providers, dependencies and coverage are JSON columns. Incidents and claims are three-year totals with optional notes.

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/businesses` | All saved profiles ordered by name and reference |
| GET | `/api/businesses/search?q=tools&offset=0&limit=20` | Names and references only, with a has_more flag. Maximum page size is 50. |
| POST | `/api/businesses` | 201 with the generated reference and synthetic flag |
| GET | `/api/businesses/{reference}` | One profile or 404 |
| PUT | `/api/businesses/{reference}` | Complete replacement of editable fields or 404 |
| GET | `/api/businesses/{reference}/questionnaire` | Current draft or null |
| PUT | `/api/businesses/{reference}/questionnaire` | Replace the current draft |
| POST | `/api/businesses/{reference}/assessment` | Assess a saved business without writing to the database |
| GET | `/api/demo` | Original read-only Stage 1A fixture |

Try a read without changing any data.

```sh
curl -s http://127.0.0.1:8010/api/businesses/CR-2026-0142 | .venv/bin/python -m json.tool
```

For profile creation or replacement, send the editable fields only. Remove `reference` and `synthetic` from copied responses. Omitting optional fields in a PUT resets them to defaults. Validation failures return 422. Database failures return 503.

## Stage 1D questionnaire and assessment

[Migration 004](migrations/versions/004_questionnaire.py) adds a nullable JSON field. A questionnaire PUT accepts a complete draft such as `{"answers":{"pam":"Partial"},"evidence":{"pam":"Synthetic review 42"}}`. Omitted controls become Unknown and omitted notes are cleared. Each note is limited to 2,000 characters. Profile edits preserve the draft. Saving replaces it without creating history.

The assessment POST takes the answers object directly. It calculates a preview independently of any stored draft. The UI loads the draft first. See [questionnaire.py](app/questionnaire.py) for questions, allowed keys and evidence prompts. The old endpoint protection key has been replaced by edr, which requires an explicit EDR answer.

From this directory, try the original sample business.

```sh
curl -s http://127.0.0.1:8010/api/businesses/CR-2026-0142/assessment \
  -H 'Content-Type: application/json' \
  -d '{"mfa":"Partial","pam":"Partial","edr":"Implemented","patching":"Partial","email":"Implemented","segmentation":"Partial","response":"Partial","training":"Partial","recovery":"Partial","backups":"Absent","unresolved":"Unknown"}' | .venv/bin/python -m json.tool
```

Each control accepts Implemented, Partial, Absent or Unknown. The unresolved incident question accepts Yes, No or Unknown. Omitted answers default to Unknown. Invalid answers return 422 and missing businesses return 404.

[Rules](app/rules.py) validates the [configuration](config/scoring_v1.json) at startup. When changing assumptions, bump the version, restart the server and run the [engine tests](tests/test_assessment.py). The [engine](app/assessment.py) takes validated objects and can run without SQLite or HTTP.

## Dashboard response

The assessment endpoint returns ranked drivers with their category, contribution, maximum points, optional action and evidence questions. Each category includes frequency and severity weights. The dashboard uses the same read-only POST for hypothetical improvements. Scoring remains at 1D.1.

## Assessment archive and PDFs

All routes below are relative to `/api/businesses/{reference}`. Both POST requests accept the questionnaire fields answers and evidence plus the complete profile from GET and the model version from the preview. The server checks for stale profile or version (409) and computes the result itself.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/assessment/pdf` | Return a draft PDF without writing history |
| POST | `/assessments` | Create one assessment and return its summary (201) |
| GET | `/assessments` | Return summaries newest first |
| GET | `/assessments/{id}` | Retrieve the frozen inputs, rules and assessment |
| GET | `/assessments/{id}/pdf` | Download the original binary PDF |

[History](app/history.py) saves the snapshot and [ReportLab document](app/report.py) together. [Migration 005](migrations/versions/005_assessments.py) blocks ordinary SQLite updates and deletes with triggers. There are no API routes for changing an archive entry. Someone with database administration or file access can still alter local data. Add equivalent database permissions or triggers when migrating to PostgreSQL. [Archive tests](tests/test_history.py) use pypdf to read generated documents and run migrations against temporary SQLite databases.

## Exposure data

[Migration 003](migrations/versions/003_exposure.py) adds a nullable JSON column. Existing records retain their original provider and software names. On the first edit the UI presents these as Cloud and Other software respectively. Reclassify them as needed.

Send a full profile on PUT, including the optional exposure object if collected. When supplied, exposure.services determines the legacy cloud_providers and dependencies lists. Each role, name and region combination must be unique. At most one Cloud service may be primary. A repeated provider in two regions is valid. Null means unknown. See [field definitions](../docs/underwriting-methodology.md).

## Schema changes and checks

The [first migration](migrations/versions/001_demo.py) creates the legacy fixture. The [second](migrations/versions/002_profiles.py) creates editable profiles. A fresh installation gets Northbridge and Willow & Finch. The local SQLite file is ignored by Git.

For a new persistent field, update the mapped model and validation types. Generate a new revision with `.venv/bin/alembic revision --autogenerate -m "describe the change"`. Read the generated upgrade and downgrade functions, including how existing rows receive values. Back up local data before applying changes. Leave released migrations intact.

```sh
.venv/bin/python -m pytest -q
.venv/bin/alembic check
```

[Profile tests](tests/test_profiles.py) use a temporary database and cover persistence, company isolation and rejected updates. [Demo tests](tests/test_demo.py) cover the old fixture. Alembic checks the configured local schema against the models.
