# SkillFolio API (server mode)

Base path: `/api`. JSON in, JSON out. The Vite dev server proxies `/api` to `http://127.0.0.1:8787`.

Authentication uses a bearer token returned by sign-in. Send it on every protected request:

```
Authorization: Bearer <session-token>
```

Errors are `{ "error": "message" }` with 400 (validation), 401 (missing/expired session), 403 (role or ownership), 404 (missing record) or 409 (duplicate). Messages are written to be shown to the user; stack traces are never returned.

## Public routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | `{ status, service, demoMode, publicPortfolio }` |
| GET | `/api/config` | `{ demoMode, publicPortfolioSupported, dataMode }` |
| POST | `/api/auth/signin` | Email + password; returns `{ user, token }` |
| POST | `/api/auth/signup` | Student registration; always creates a student, never an admin |
| POST | `/api/demo/signin` | Demo sign-in (`{ role: "student" \| "admin" }`) when demo mode is enabled |
| GET | `/api/public/portfolio/:slug` | Published portfolio JSON; 404 unless explicitly published and public portfolios are enabled |

## Authenticated session

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/auth/session` | Current actor (`id`, `role`, `name`, `studentId`) |
| POST | `/api/auth/signout` | Revokes the current session token |

## Generic resources

The REST layer mirrors the shared `DataAdapter` contract:

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/resources/:resource` | List visible rows |
| GET | `/api/resources/:resource/:id` | Read one visible row |
| POST | `/api/resources/:resource` | Create a row |
| PATCH | `/api/resources/:resource/:id` | Update a row |
| DELETE | `/api/resources/:resource/:id` | Delete a row |

Query parameters for list: `where` as `field=value` pairs (JSON-encoded values are accepted), `search`, `orderBy`, `direction=asc|desc`, `limit`.

Server-side rules, not client choices, decide scope:

- Students receive only their own rows for owned resources (grades, attempts, projects, certifications, preferences, validations, plans, activities, support requests, portfolio settings and so on).
- Students may read the shared catalogues (domains, skills, careers, requirements, questionnaires, published versions, questions/options, academic calendar, grading scales, settings).
- `users` is reduced to the caller's own account; `sessions` is never readable; `activityLogs` is administrator-only in server mode.
- Students cannot create or update accounts, questionnaires, questions, domains, careers, requirements, plans, activities or logs.
- Student writes are sanitised: ownership fields are overwritten with the caller's ids, certifications and grades are forced to `pending` with review fields cleared, and portfolios cannot be made public through the generic update route.
- Unknown resources, unknown columns and unknown ids return 404; duplicate keys return 409.

## Actions

Actions carry the multi-record workflows that must stay consistent. They validate input, run the shared algorithm and persist every related row.

| Action | Payload | Who |
| --- | --- | --- |
| `assessment.submit` | `{ questionnaireId, versionId?, answers, assessmentType }` | Student (own attempt) |
| `career.select` | `{ careerId }` | Student |
| `career.validate` | `{ careerId }` | Student |
| `development.generate` | `{ careerId }` | Student |
| `development.update` | `{ activityId, knowledgeCheckAnswers?, evidenceUrl?, reflection?, postAssessmentLevel? }` | Student (own activity) |
| `profile.save` | `{ patch }` | Student (own profile) |
| `portfolio.share` | `{ isPublic, slug? }` | Student (own portfolio, server mode) |
| `competency.verify` | `{ studentId, domainId, level, note }` | Administrator |
| `certification.review` | `{ certificationId, decision, notes }` | Administrator |
| `grade.review` | `{ gradeId, decision, notes? }` | Administrator |
| `account.status` | `{ userId, status }` | Administrator |
| `questionnaire.publish` | `{ questionnaireId, changeNote }` | Administrator |
| `questionnaire.transition` | `{ questionnaireId, status, notes? }` | Administrator |
| `support.respond` | `{ requestId, message, status? }` | Administrator |
| `demo.signin` | `{ role }` | Public when demo mode is on |
| `student.register` | registration input | Public |

`assessment.submit` is available in both adapters; in static mode the same action runs against local storage. Published questionnaire content is read from the frozen `questionnaireVersions.content`, so answers are scored against the version the student actually saw. Re-submitting an attempt in progress is rejected once it is submitted.

## Uploads

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/uploads` | Base64 `{ filename, contentType, base64 }`; validates PDF/PNG/JPEG/WebP and the size cap, writes through the storage module, returns `{ url, bytes }` |

Static mode uses a `FileReader` data URL capped at 1.5 MB and stores it with the record; the UI labels this as demonstration storage.

## CORS and security

- `CORS_ORIGIN` (default `http://localhost:3000`) is the only browser origin allowed.
- Helmet-style headers, JSON body limit (5 MB) and a request size guard are applied globally.
- Passwords are hashed with scrypt and a per-user salt; sessions are random 32-byte tokens stored server-side with expiry.
- Administrator provisioning is a CLI operation, not an API route. The API never returns password hashes.
- Activity logs record the authenticated actor id and role for administrative actions, account changes, reviews and publishes.
