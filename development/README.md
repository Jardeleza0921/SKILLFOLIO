# Development record

PROFUMES was built phase by phase, keeping the full scope rather than replacing modules with mockups. This file records what each phase delivered and the decisions that shaped it.

## Phase 1 — Architecture and identity

- Vite + React 18 + TypeScript project with Tailwind; original navy `#0f2140`, brand blue `#0072ce` and teal `#1fae9b` system.
- Folder contract: `components`, `pages`, `contexts`, `hooks`, `services`, `lib`, `data`, `shared`, `algorithms`, `server`, `types`, `tests`, `docs` (this folder records the process; runtime code lives in `src`).
- One domain model in `src/types` used verbatim by the static adapter, REST adapter, SQLite store and algorithms.
- Two operating modes behind a single `DataAdapter`: static (HashRouter, local storage) and server (BrowserRouter, REST + SQLite).
- Diagrams: ERD, DFD 0/1, flowchart, use-case (`docs/database.md`, `docs/diagrams.md`).

## Phase 2 — Authentication

- Student registration and sign-in; demo accounts seeded for both modes.
- Administrator accounts only through `npm run provision:admin` (scrypt hash, one-time password print, no API route).
- Server sessions stored in SQLite, revoked on sign-out; suspended accounts cannot start a session.
- Static mode documents its demo-only SHA-256 authentication limits in the UI and README.
- Route guards in React Router plus API-level authorisation.

## Phase 3 — Academic system

- Years, semesters, subjects, units, grades, configurable grading scale and standing bands.
- Student grade submission is pending by default; administrators verify or reject with notes.
- Unit-weighted semester and cumulative averages with exclusion reasons, trend and academic reports.
- Admin academic management covers the calendar, subjects, scales and verification queue.

## Phase 4 — Competency assessment

- Ten domains and thirty skills, thirteen activity templates, twenty-question questionnaire seed.
- Questionnaire lifecycle: draft → technical → validation → approved → published → archived, with validation notes.
- Publishing freezes questions, options, weights and domains in `questionnaireVersions.content`; attempts link `versionId`.
- Pre/post attempts, per-domain scoring, assessment history, results explanation and recommendation of development activities.
- Self-declared, assessment, project, certification and administrator-verified evidence stay separate.

## Phase 5 — Professional portfolio

- Projects with contribution, technologies, domain links, screenshots and repository/demo links.
- Certifications and achievements with evidence attachments and review status.
- Resume and portfolio previews, print/PDF export, section visibility and sharing.
- Admin verification queue with notes and review history.

## Phase 6 — Career validation

- Thirteen career roles with weighted competency requirements and minimum levels.
- Explorer, comparison, preference selection, matching, validation and gap analysis.
- Validation weights configurable; competency alignment enforced as dominant.
- Students may keep any career regardless of the result; the UI states this explicitly.

## Phase 7 — Development

- Plans generated from actual gaps; foundation/core/advanced activities with objectives, instructions, criteria, knowledge checks and evidence requirements.
- Evidence URLs, reflections and knowledge-check scoring.
- No level is credited for completion alone; post-assessment can credit the demonstrated level.

## Phase 8 — Administration

- Dashboard metrics and charts calculated from records.
- Student management, academic management, questionnaire authoring and publishing, competency framework, careers, certification review, development activities, reports with CSV export, support queue, audit log and settings.
- Single administrator shell with one navigation system and one mobile menu.

## Phase 9 — Verification

- `npm run typecheck` for the app and node projects.
- `npm test`: 29 Vitest algorithm/static-mode assertions plus the typed server integration script (auth, sessions, persistence, constraints).
- `npm run build` and `npm run build:static`.
- Manual browser review of both portals in the preview environment.
- GitHub Pages workflow builds the static mode.

## Deliberate decisions and limitations

- **Administrator roles** use `users.role` plus a code-level resource policy instead of separate role/permission tables. This keeps authorisation in one auditable place; the entity list in the brief is documented as a simplification.
- **Attachments** are not stored in SQLite. The server writes files and serves them read-only; static mode stores size-limited data URLs because GitHub Pages has no server storage.
- **Public portfolios** only exist in server mode. Static mode hides sharing rather than pretending a link can retrieve another browser's local data.
- **Alignment percentages** are explainable indicators. The system never claims scientific validation and never blocks a career choice.
- Demo data is labelled in the interface and never mixed into a real account.

## Phase PROFUMES — rebrand, theming and new modules

- Rebranded the entire application from SkillFolio to PROFUMES (titles, navigation, authentication screens, dashboards, metadata, workflow name, docs) while keeping internal type names stable to avoid breaking the shared data contract.
- Added a real theme engine (`src/lib/themes.ts`, `ThemeContext`): five complete palettes with light/dark appearances, generated 50–900 scales, semantic tokens, pre-paint application and persistence. Every neutral utility across ~60 files was remapped to semantic tokens so themes apply globally instead of only to the shell.
- Redesigned the shell and landing page with layered surfaces, soft-depth cards and a panel-based navigation; added per-route lazy loading.
- Added the student **Experience & achievements** module (internships, volunteer and freelance work, seminars, workshops, training, awards) with evidence attachments.
- Split presentation into a real **Résumé builder** (three layouts, section control, PDF via print, honest labels) and a **Portfolio & sharing** page with a live reader preview.
- Extended the profile with professional objective, technical interests and personal strengths, using an additive SQLite migration (`ALTER TABLE ADD COLUMN`) that preserves existing rows.
- Added theme contrast/palette tests and admin monitoring for student achievement records.
