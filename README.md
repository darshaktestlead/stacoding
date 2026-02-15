# STA Coding Challenge (Ready Project)

This repo implements the **STA Coding Challenge** requirements (UI + API) using:

- **TypeScript**
- **Playwright** (browser automation)
- **Cucumber / Gherkin** (BDD)

## What’s included

### UI (TfL Journey Planner)
Covers the required scenarios:
- Plan a valid journey using **autocomplete suggestions** (From/To)
- Validate **walking** and **cycling** time are shown
- Edit preferences: **least walking** and update the journey
- View details and verify **access information**
- Invalid journey shows an error and no results
- Empty journey shows validation errors

### API (OpenLibrary)
Validates:
- response code
- response time
- number of results
- expected bibkeys
- thumbnails: downloads images, stores them under repo, and compares against baseline

## Quick start

```bash
npm install
npm run test:ui
npm run test:api
```

Artifacts:
- `artifacts/` contains screenshots for failed UI scenarios
- `reports/cucumber-report.json` contains a Cucumber JSON report

## Baseline thumbnails (API)

The first time you run `npm run test:api`, if baseline files don’t exist yet, the test will:
- download thumbnails to `src/assets/processed/`
- copy them into `src/assets/baseline/` (so you can commit them)

After that, tests compare **SHA-256 hashes** of baseline vs downloaded images.

## Additional scenarios (what else I’d test)

### Functional
- Swap From/To
- Date and time selector (future, past, “arrive by”)
- Step-by-step route info correctness
- Station closure / disruption banners affecting routing
- Autocomplete: partial inputs, typos, keyboard navigation

### Non-functional
- Accessibility: keyboard-only journey planning, ARIA labels, contrast
- Performance: autocomplete response time, results rendering time
- Resilience: graceful errors on network/API failures
- Cross-browser: Chromium + Firefox + WebKit (smoke)

## Development decisions

- **Page Object Model** for maintainability (`src/pages/JourneyPlannerPage.ts`)
- **Cucumber hooks** manage browser lifecycle and screenshots on failures
- Locators are written to be **robust** (with fallbacks), to survive minor DOM changes.

## AI usage disclaimer
AI assistance was used to speed up boilerplate creation and improve structure. All code was reviewed, adjusted, and validated logically.

---
Generated on 2026-02-15.
