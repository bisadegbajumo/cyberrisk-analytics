# Frontend · React and TypeScript

[Project home](../README.md) · [API](../backend/README.md)

Run these commands from this folder with Node 24. Start the API in a separate terminal.

```sh
npm ci --cache .npm-cache
npm run dev
```

Open [the dashboard](http://127.0.0.1:5173/). [Vite](vite.config.ts) forwards requests beginning with `/api` to port 8010. The browser uses relative paths, so the API address lives in one development configuration file.

## Where to make a change

| Task | Start here | What to look for |
| --- | --- | --- |
| Change startup or retry behaviour | [main.tsx](src/main.tsx) | Fetch once when App mounts. Show the loading, error or ready state. |
| Change navigation or business selection | [Workspace.tsx](src/Workspace.tsx) | Page names, selected reference and unsaved changes warning |
| Change search behaviour | [BusinessPicker.tsx](src/BusinessPicker.tsx) | Name or reference search, keyboard selection and pagination |
| Change dropdowns | [ProfileOptions.tsx](src/ProfileOptions.tsx) | Industry, country, sensitive data types and cloud suggestions |
| Inspect maturity groups | [MaturityRows.tsx](src/MaturityRows.tsx) | Hover or activate a stage to view its controls and current answers |
| Edit exposure fields | [ExposureFields.tsx](src/ExposureFields.tsx) and [Numeric.tsx](src/Numeric.tsx) | Service rows, resilience and optional numeric inputs |
| Explain review prompts | [exposure.ts](src/exposure.ts) and [ExposureSummary.tsx](src/ExposureSummary.tsx) | Convert form values, identify gaps and render report details |
| Change a field or validation message | [ProfileForm.tsx](src/ProfileForm.tsx) | Numeric inputs, repeated records and submit handler |
| Change what reaches the API | [profiles.ts](src/profiles.ts) | Profile type, form conversion and requests |
| Change a control’s options | [assessment.ts](src/assessment.ts) | Keep answer types aligned with the API. The server supplies stages and penalties |
| Change the questionnaire layout | [SecurityControls.tsx](src/SecurityControls.tsx) | Status, conditional follow-up, evidence notes and Save draft |
| Change a risk label or suggested action | [bands.ts](src/bands.ts) | Display colours and descriptions. Band boundaries come from the API |
| Change the dashboard review | [Dashboard.tsx](src/Dashboard.tsx) | Ranked drivers, decision reasons, evidence and actions |
| Change the chart or hover labels | [RiskBreakdown.tsx](src/RiskBreakdown.tsx) and [RiskGauge.tsx](src/RiskGauge.tsx) | Expandable categories, SVG arcs and hover state |
| Change the improvement preview | [ControlScenario.tsx](src/ControlScenario.tsx) | Selected controls change a temporary copy of the answers. A separate assessment request recalculates the scenario. |
| Change shared results or report wording | [AssessmentSummary.tsx](src/AssessmentSummary.tsx) and [ReportPreview.tsx](src/ReportPreview.tsx) | Both use the same preview result |
| Change layout or colours | [style.css](src/style.css) | Search for the class name or the variables under #cyberdesk |

## Reports and history

[ReportActions](src/ReportActions.tsx) sends the current profile, scoring version, answers and evidence through [history.ts](src/history.ts). The server either returns a draft PDF or creates a snapshot. [AssessmentHistory](src/AssessmentHistory.tsx) requests lightweight summaries, then loads the selected and earlier records. Switching businesses clears selection and cancels obsolete requests. Categories are matched by name and control answers by key, independently of rank.

## What survives a refresh?

The URL fragment identifies the selected profile. The API returns the saved data. [useQuestionnaire](src/useQuestionnaire.ts) caches each business separately and loads the saved draft from the API. Switching businesses keeps edits in memory. Save draft writes all answers and notes to SQLite. Refresh loses unsaved changes. The useAssessment hook requests a new calculation when the saved profile or answers change. It cancels obsolete requests and only renders results matching the current inputs.

## Check your work

Run `npm test` for [answer defaults](src/assessment.test.ts) and [FastAPI integration](tests/exposure.integration.test.jsx), [form conversion](src/profiles.test.ts) and [view consistency](src/views.test.tsx). Run `npm run build` for TypeScript checking and a production build. These tests do not click through a browser. Check both the dashboard and report after a visual change.

The [exposure integration test](tests/exposure.integration.test.jsx) requires the backend virtual environment from the root setup instructions. It sends a form payload through FastAPI's test client into temporary SQLite storage and saves and reloads the questionnaire, then renders the API result in all three views. No running server is required.
