# SkillFolio

**Academic growth, demonstrated skills, validated direction.**

SkillFolio is an IT student academic and competency profiling, portfolio development and career-path validation system. It connects five areas that are usually handled in separate tools: academic records, IT competency assessment, practical evidence and certifications, career choice validation, and a professional portfolio.

> SkillFolio alignment percentages are explainable system-generated guidance. They are **not** scientifically validated predictions of career success, and they never prevent a student from choosing a career.

---

## What the system does

| Area | Student | Administrator |
| --- | --- | --- |
| Academics | Record semesters, subjects and grades; see unit-weighted averages and trends | Manage years, semesters, subjects, grading scales and verify or reject grades |
| Competency assessment | Take pre/post assessments, review per-domain results and evidence, retake after development | Author questionnaires, run the draft → technical → validation → approved → published workflow, publish immutable versions |
| Projects & certifications | Document projects, contributions, technologies, links; submit certifications and achievements | Review evidence and verify or reject certifications with notes |
| Careers | Explore 13 IT roles, compare requirements, select a preferred career, validate it, generate a development plan | Manage roles, weighted requirements, minimum levels, visibility |
| Development | Work foundation → core → advanced activities, submit evidence, pass knowledge checks, record post-assessment | Create activities, assign knowledge checks, monitor demonstrated progress |
| Portfolio | Build and preview a resume and portfolio, control section visibility, print/PDF export, share when hosted | Reports, analytics, support queue and audit log |

Two roles exist: **student** and **admin**. Public registration always creates a student; administrators are provisioned from the server only.

## Technology

- React 18, TypeScript, Vite, React Router
- Tailwind CSS with an original navy / professional blue / teal design system
- Lucide React icons, Recharts charts
- Node.js + Express + SQLite (`node:sqlite`, no native compilation)
- Vitest for algorithm and adapter tests; a typed server integration script
- Shared algorithms used unchanged by the browser, the server actions and the tests

## Operating modes

### Static mode (GitHub Pages, the default)

- Runs entirely in the browser with `HashRouter`.
- Persists seeded demo records and user-created records in `localStorage` under `skillfolio.static.v1`.
- Uses salted SHA-256 password digests **for demonstration only**. There is no central authentication, no revocation across devices, and a user can edit their own local storage. The UI says so.
- Records are local to one browser profile. Nothing is shared between devices.
- Public portfolio links are unavailable because there is no shared storage to retrieve them from.

### Server mode (school-hosted)

- Express API with SQLite, server-side sessions and scrypt password hashes.
- Shared accounts and records, server-side authorisation on every request, server-side validation and activity logging.
- Uploaded evidence stored on disk under `server/uploads` through a storage module; attachments are capped at 3 MB (PDF, PNG, JPEG, WebP).
- Public portfolio endpoints exist only in this mode, and only for portfolios the student explicitly publishes.

Both modes implement the same `DataAdapter` interface, so pages and algorithms are identical.

## Quick start

Requirements: Node.js 22.5+ (24 recommended for `node:sqlite`).

```bash
npm install
npm run dev          # Vite on http://localhost:3000, static mode
```

Server mode (two terminals):

```bash
npm run dev:api      # Express + SQLite on http://localhost:8787, seeds demo data on first run
npm run dev          # Vite on :3000, proxies /api to :8787
```

To make the web app talk to the API, build/run with `VITE_DATA_MODE=server`:

```bash
VITE_DATA_MODE=server npm run dev
```

Production builds:

```bash
npm run build        # server-mode frontend (BrowserRouter)
npm run build:static # GitHub Pages build (HashRouter, static adapter)
```

Database and accounts:

```bash
npm run seed                                  # seed an existing database with demo data
npm run provision:admin -- --email admin@school.edu --name "Registrar"
```

`provision:admin` prints a generated temporary password **once** and stores only a salted scrypt hash. It refuses to create a second account with the same email and only creates administrators.

## Demo accounts

Demo data is seeded in both modes. Demo buttons call a dedicated demo sign-in action and never print passwords in the UI.

| Role | Email | Password (demo only) |
| --- | --- | --- |
| Student (full profile) | `alex.reyes@student.skillfolio.demo` | `Student123!` |
| Student (empty state) | `maya.cruz@student.skillfolio.demo` | `Student123!` |
| Administrator | `admin@skillfolio.demo` | `Admin123!` |

Demo accounts are labelled in the interface. They exist only when demo mode is enabled (`DEMO_MODE`, default on unless `NODE_ENV=production`).

## Project structure

```
src/
  algorithms/     seven documented, versioned, testable scoring modules
  components/     reusable UI primitives, charts, application shell
  contexts/       authentication, toasts, student workspace data
  data/           competency, questionnaire, career catalogs and demo seed
  hooks/          administrator data bundle and derived helpers
  lib/            formatting, ids, CSV export, class names
  pages/          landing, auth, student portal, administrator portal, public portfolio
  services/       DataAdapter contract, static adapter, REST adapter
  shared/         design/business constants, grading bands, algorithm versions
  types/          shared domain model
server/           Express API, schema, store, auth, actions, seeding, provisioning
tests/            algorithm, static-mode and server integration tests
docs/             algorithm, database, diagram and API notes
development/      development record and phase notes
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server on port 3000 |
| `npm run dev:api` | API with watch mode on port 8787 |
| `npm run dev:all` | Both processes together |
| `npm run typecheck` | TypeScript check of the app project |
| `npm test` | Vitest suite plus the server integration checks |
| `npm run test:server` | Server integration checks only |
| `npm run build` | Type-check and production build |
| `npm run build:static` | Static-mode production build |
| `npm run seed` | Seed a database |
| `npm run provision:admin` | Securely create an administrator |

## Environment variables

| Variable | Default | Used by |
| --- | --- | --- |
| `PORT` | `8787` | API; Vite uses `3000` |
| `VITE_DATA_MODE` | `static` | Frontend adapter selection |
| `DATABASE_PATH` | `server/data/skillfolio.db` | SQLite file |
| `UPLOAD_DIR` | `server/uploads` | Evidence file storage |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed browser origin |
| `DEMO_MODE` | on unless production | Demo accounts and demo sign-in |
| `API_TARGET` | `http://127.0.0.1:8787` | Vite proxy target |

Never commit a real `.env`, database file or uploaded evidence.

## Grading, levels and alignment

- **Academic average** = Σ(grade × units) ÷ Σ(units) over included records. Pending records are excluded unless the active grading scale allows unverified grades; incomplete subjects are excluded and reported, never counted as failures. Administrators configure the passing grade, range and standing bands.
- **Competency levels** 0–4: Not Yet Demonstrated, Beginner, Developing, Proficient, Advanced. Thresholds: 25 / 45 / 65 / 85 %.
- **Evidence categories stay separate**: self-declared, assessment-demonstrated, project-supported, certification-supported, administrator-verified. Self-declared skills never raise the computed level. Projects support at most Proficient; a verified certification supports Proficient; a single assessment is an indicator, not a permanent label.
- **Career alignment** uses weighted competency requirements. Missing evidence counts as level 0 for the indicator but is explicitly reported. Competency alignment carries at least 50% of validation weight (60% by default); grades, projects, certifications and interests add context only.
- **Development progress** never awards mastery for clicking complete. A knowledge check needs ≥ 70% plus accepted evidence to credit one level, or a linked post-assessment can credit the demonstrated level directly.

Full formulas, versions, thresholds and test coverage are in [docs/algorithms.md](docs/algorithms.md).

## Data and privacy

- Grades, assessment answers and private profile information are private by default.
- The portfolio only shows sections the student leaves visible; unverified claims are labelled and excluded from verified counts.
- Public portfolio links exist only in server mode and require an explicit publish action plus a slug.
- Students can read and write only their own records; administrators can manage all records. Authorisation is enforced by the API, not just by hidden navigation.
- Uploaded files are validated by type and size and served from a dedicated uploads route; they are never stored as base64 in the database.

## Documentation

- [docs/algorithms.md](docs/algorithms.md) — formulas, thresholds, versions and test cases
- [docs/database.md](docs/database.md) — schema, relationships, indexes and ERD
- [docs/diagrams.md](docs/diagrams.md) — DFD level 0 and 1, system flowchart, use-case diagram
- [docs/api.md](docs/api.md) — API surface, scoping and error behaviour
- [development/README.md](development/README.md) — phase record and design decisions

## Deployment

GitHub Pages (static mode) is configured in `.github/workflows/deploy-pages.yml`. Push to `main`, enable Pages → GitHub Actions, and the workflow builds with `VITE_DATA_MODE=static` and publishes `dist`. Hash routing means deep links such as `#/app/career-validation` work on Pages without server rewrites.

Server mode is a normal Node process behind a reverse proxy. Put the built frontend behind the same origin, set `VITE_DATA_MODE=server` at build time, set `CORS_ORIGIN` to the public origin, back up the SQLite file and the uploads directory, and run the API with a process manager.
