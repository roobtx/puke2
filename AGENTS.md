# Repository Guidelines

## Project Structure & Module Organization
- `card-game-frontend/` — Next.js UI (TypeScript). Key dirs: `src/app`, `src/components`, `public`.
- `card-game-backend/` — Next.js API + WebSocket server (TypeScript). Key dirs: `src/app`, `src/lib`, `src/types`.
- Root tests and tools — Playwright config (`playwright.config.js`), E2E scripts `*-test.js` and `*-verification.js`, helper scripts (`dev-*.sh`, `prod-*.sh`, `status.sh`, `start-all-services.*`).
- Data/config assets — SQL exports (`card*.sql`, `mysql_import.sql`), `nginx.conf`, logs in `logs/`, reports in `playwright-report/` and `test-results/`.

## Build, Test, and Development Commands
- Install deps: `npm install` (root), then `cd card-game-frontend && npm install`, `cd card-game-backend && npm install`.
- Dev (recommended): `./dev-start.sh` starts frontend (3000) and backend (3002); `./dev-stop.sh` to stop.
- Per app dev: `cd card-game-frontend && npm run dev`; `cd card-game-backend && npm run dev` (WebSocket: `npm run websocket`).
- Build/serve: `cd <app> && npm run build && npm run start`.
- E2E tests (root): `npx playwright test` (UI: `npx playwright test --ui`; report: `npx playwright show-report`). Playwright auto-starts dev servers via `webServer`.

## Coding Style & Naming Conventions
- Indentation 2 spaces; TypeScript in app folders, CommonJS in root utilities.
- React components PascalCase; hooks `useXxx`; files in `src/lib` are lowercase with hyphens when not components.
- Tests follow `*-test.js` or `*-verification.js` (matched by Playwright).
- Lint/type-check: `cd <app> && npm run lint && npm run type-check`. Fix lint issues before PRs.

## Testing Guidelines
- Framework: `@playwright/test`. Keep tests deterministic and idempotent.
- Run a single test: `npx playwright test path/to/file -g "name"`.
- Artifacts: HTML report in `playwright-report/`, JSON in `test-results.json`, screenshots/videos enabled by default.

## Commit & Pull Request Guidelines
- Commits: imperative mood, concise subject, optional Conventional Commit prefix (e.g., `feat:`, `fix:`). Reference GitLab issues (e.g., `#123`).
- PRs: clear description, reproduction steps, risks, and rollback notes. Include links to reports/screenshots for UI changes.

## Security & Configuration Tips
- Do not commit secrets. Use `.env.local` files (samples exist) for DB and API config. Common vars: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `NEXT_PUBLIC_API_BASE_URL`.
- If ports change, update app env and verify Playwright `baseURL`/`webServer` settings before running tests.

