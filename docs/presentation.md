# Résumé and portfolio presentation

PROFUMES separates two related outputs from the same record set:

| Output | Route | Audience | Source of truth |
| --- | --- | --- | --- |
| Résumé | `/app/resume` | The student (download/print) | Profile, education, technical skills, completed projects, credentials, experience, awards, training |
| Portfolio | `/app/portfolio` → `/portfolio/:slug` | A reader with the shared link | The same records, filtered by per-section visibility |

## Résumé builder

- Three layouts (`classic`, `modern`, `compact`), persisted in `portfolioSettings.theme`.
- Section toggles per preview. A section with no records is disabled and omitted; no placeholder content is ever rendered.
- Verification labels: credentials carry `verified` or `self-reported`; competencies are labelled `(assessed)`.
- Academic figures come from the unit-weighted academic algorithm, including the exported grading policy, and appear only when verified grades exist.
- Export uses the browser print dialog. The `.resume-sheet` print stylesheet forces a white background and near-black text so a dark theme never produces an unreadable PDF.

## Portfolio presentation

- Sections: profile, summary, education, competencies, projects, verified credentials, experience and recognition, strengths, career direction.
- Visibility is stored in `portfolioSettings.sectionVisibility` and enforced when the payload is assembled, not only hidden in the UI.
- Grades, individual assessment responses and private contact fields are never included in the public payload.
- Static mode shows a full local preview but disables publishing: without a shared server there is nothing another device could retrieve. The interface says so instead of offering an inert link.
- Server mode exposes `/api/portfolio/:slug`; only a published (`isPublic`) record with an enabled section returns data.

## Completion scoring

`src/algorithms/portfolio.ts` weights sections (profile 10, summary 10, education 10, competencies 20, projects 20, credentials 15, career 10, soft skills 5). Hidden sections do not count toward completion. The result drives the rings and progress bars on the dashboard, résumé and portfolio pages.
