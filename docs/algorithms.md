# SkillFolio algorithms

Every algorithm is an independent TypeScript module under `src/algorithms`, with no UI or transport dependency. The same function is called by student pages, administrator pages, the server action layer and the tests. Each result includes an `AlgorithmBreakdown` (summary, steps, assumptions) and the algorithm version used, so historical results stay reproducible.

| Module | Version | Tests |
| --- | --- | --- |
| `academic.ts` | `academic-performance@1.0.0` | `tests/algorithms.test.ts` |
| `competency.ts` | `it-competency@1.0.0` | `tests/algorithms.test.ts` |
| `careerMatch.ts` | `career-match@1.0.0` | `tests/algorithms.test.ts` |
| `careerValidation.ts` | `career-validation@1.0.0` | `tests/algorithms.test.ts` |
| `skillGap.ts` | `skill-gap@1.0.0` | `tests/algorithms.test.ts` |
| `development.ts` | `development-progress@1.0.0` | `tests/algorithms.test.ts` |
| `portfolio.ts` | `portfolio-completion@1.0.0` | `tests/algorithms.test.ts` |

Version strings live in `ALGORITHM_VERSIONS` (`src/shared/constants.ts`). A scoring change that alters results must bump the version and add a test; published assessment versions are immutable and attempt results keep the version that produced them.

---

## 1. Academic Performance Algorithm

**Purpose:** semester and cumulative averages from grade records under a configurable institutional policy.

**Inputs:** grade records (`gradeValue`, `status`, `units`, semester, year, subject) and an optional policy.

**Policy defaults:** passing 75, range 0–100, unverified excluded, incomplete excluded, unit-weighted. Administrators can change these per grading scale.

**Exclusion rules (each record is reported with a reason):**

1. No numeric value (incomplete/pending) → excluded unless `includeIncomplete` is on.
2. Non-finite or outside the configured range → excluded.
3. Status `rejected` → always excluded.
4. Status `pending` → excluded unless `includeUnverified` is on.
5. Units ≤ 0 → excluded.

**Formula:**

```
semester average   = Σ(grade × units) ÷ Σ(units)   over included records in that semester
cumulative average = Σ(grade × units) ÷ Σ(units)   over all included records
```

Arithmetic mean is used instead when `weightedByUnits` is false. Units earned count included records at or above the passing grade. Trend compares the last two non-null semester averages; a delta within ±0.5 is flat, fewer than two averages is `insufficient`.

**Worked example (used by the tests):** 90×3 and 80×2 in semester 1 → 86.00; 70×3 verified and 60×1 pending in semester 2 → 70.00 (the pending record is excluded); cumulative (270+160+210) ÷ 8 = 80.00; units earned 5 (the 70 is below the 75 pass mark). With unverified grades included the cumulative becomes (270+160+210+60) ÷ 9 = 77.78.

**Assumptions:** only verified records are official by default; incomplete subjects are not failures; the policy is the single source of truth for standing labels.

---

## 2. IT Competency Evaluation Algorithm

**Purpose:** objective scoring of assessment answers per competency domain, keeping evidence categories separate.

**Question normalisation:**

- Single choice: `normalised = option.score ÷ max option score`.
- Multiple choice: `normalised = mean(selected scores, capped at maxSelections) ÷ max option score`.
- Rating scale: treated as a single selection over its scored options.
- No answer or no positive option score: 0.

**Domain and overall score:**

```
domain %   = Σ(question weight × normalised score) ÷ Σ(question weight in domain) × 100
overall %  = Σ(question weight × normalised score) ÷ Σ(all question weight) × 100
```

**Levels:** 0–24.99 Not Yet Demonstrated (0), 25–44.99 Beginner (1), 45–64.99 Developing (2), 65–84.99 Proficient (3), 85–100 Advanced (4).

**Evidence aggregation:** for each domain, the computed level is the maximum of independently stored categories:

| Category | Maximum contribution | Rule |
| --- | --- | --- |
| Self-declared | none | displayed for comparison, never raises the computed level |
| Assessment | 4 | domain percentage through the thresholds |
| Projects | 3 | 1 relevant completed project → 2; 2+ → 3 |
| Certification | 3 | pending → 2; verified → 3 |
| Administrator verification | 4 | explicit verified level; evidence-only verification → 2 |

`computedLevel = max(assessment, project, certification, verified)`. It is deliberately not an average of claims, so a student cannot offset a missing assessment by self-declaring.

**Assumptions:** unanswered questions score 0 and are listed; a single attempt is an indicator, not a permanent label; practical tasks remain separate evidence records.

**Tests cover:** complete attempt = 100% / level 4; empty attempt = 0% with two unanswered; self-declared level 4 does not raise computed level; project and verified-certification caps.

---

## 3. Career Matching Algorithm

**Purpose:** weighted comparison of evidenced competencies with a career's requirements.

```
attainedRatio = min(studentLevel, requiredLevel) ÷ requiredLevel
contribution  = requirementWeight × attainedRatio
score         = Σ(contribution) ÷ Σ(weights) × 100
```

`requiredLevel` is at least 1. Missing evidence is level 0 for the indicator, flagged (`missingEvidence`) and counted in the breakdown, never silently interpreted as inability. Extra strength beyond a requirement is capped so it cannot mask another gap.

**Classifications:** ≥ 80 Strong Alignment, ≥ 65 Good Alignment, ≥ 45 Developing Alignment, otherwise Needs Further Development.

**Worked example:** Software Development weight 0.5 requiring level 3, student at 2 → 0.3333; Database weight 0.5 requiring 2, student at 2 → 0.5; score = 0.8333 ÷ 1 × 100 = 83.33 (Strong Alignment).

**Assumption:** the percentage is an explainable alignment indicator, not a hiring prediction.

---

## 4. Career Choice Validation Algorithm

**Purpose:** evaluate the student's chosen career with competency alignment dominant and other evidence as context.

```
factorContribution = (factorScore ÷ 100) × factorWeight × 100
validationScore    = Σ factorContribution
```

| Factor | Default weight | Score |
| --- | --- | --- |
| Competency alignment | 0.60 | career match score |
| Academic support | 0.15 | verified cumulative average, 0 when none |
| Practical evidence | 0.10 | relevant completed projects ÷ completed projects |
| Certification evidence | 0.10 | 70% verified share + 30% relevance bonus |
| Stated interest | 0.05 | 100 explicit match, 40 no explicit match, 0 none recorded |

Weights are stored in `systemSettings` under `validation.weights` and edited in **Admin → Settings**. The UI and API refuse weights that total anything other than 1.00 or that put competency alignment below 0.50. Weights are normalised by their total when computing, so historical configurations stay reproducible.

Each factor returns its weight, raw score, contribution, explanation and status (`strength`, `neutral`, `gap`). Missing factors contribute 0 and are reported. The student may keep the career at any classification; the record is guidance, and the breakdown states that.

**Tests cover:** five factors, competency weight 0.60, contributions sum to the score, explicit-interest and no-evidence cases, gaps returned alongside the result.

---

## 5. Skill Gap Algorithm

**Purpose:** compare current evidenced levels with the selected career's minimums.

```
gap           = max(0, requiredLevel − currentLevel)
priorityScore = gap × requirementWeight
readiness     = met requirements ÷ total requirements × 100
```

Priority: high ≥ 0.5, medium ≥ 0.2, otherwise low. Outputs separate `met`, `insufficient` (some evidence but below requirement) and `missingSkills` (no evidence at all). Gap rows are persisted with the validation result so the development plan is reproducible.

**Assumption:** zero evidence means "not yet demonstrated", not "incapable".

---

## 6. Development Progress Algorithm

**Purpose:** measure demonstrated improvement rather than button clicks.

**Knowledge check:** `score = correct answers ÷ answers × 100`; pass mark 70%.

**Evidence acceptance:** an evidence URL **and** a reflection of at least 20 characters.

**Credited level:**

```
if postAssessmentLevel > baselineLevel → postAssessmentLevel
else if knowledgeCheckPassed && evidenceAccepted → min(4, baselineLevel + 1)
else → baselineLevel
```

Status is `completed` only when improvement is demonstrated **and** (the check passed or a post-assessment is linked); otherwise `in_progress`. Progress is 100% with demonstrated improvement, 75% with a check or evidence only, 40% otherwise. Plan progress is the share of completed activities, broken down by foundation/core/advanced tier.

**Tests cover:** 100% and 0% checks, one-level credit with check + evidence, no credit without evidence, and direct credit from a post-assessment.

---

## 7. Portfolio Completion Algorithm

**Purpose:** weighted completeness from actual records, with verification and visibility respected.

| Section | Weight | Complete when |
| --- | --- | --- |
| Personal profile | 10 | name, contact email, institution and course present |
| Professional summary | 10 | ≥ 60 characters |
| Educational background | 10 | academic history > 10 characters |
| Technical competencies | 20 | ≥ 3 domains with computed level > 0 |
| Projects | 20 | ≥ 1 completed project |
| Certifications | 15 | ≥ 1 **verified** certification |
| Career direction | 10 | current career preference with a resolvable role |
| Soft skills | 5 | ≥ 3 listed |

```
completion = Σ(weights of complete sections) ÷ Σ(all weights) × 100
```

A section hidden in portfolio settings is not complete, and the detail explains why. Pending certifications and unfinished projects set `awaitingEvidence` instead of counting as complete, so unverified claims never inflate completion. Section weights are configurable in `PORTFOLIO_SECTIONS`.

**Tests cover:** 100% on a fully evidenced profile, awaiting-evidence flagging, visibility handling and version reporting.

---

## Reproducibility and validation

- Every stored result carries its algorithm version and breakdown.
- Published questionnaire versions freeze questions, options, weights and domains; attempts link to the exact `versionId`, so later edits cannot rewrite history.
- Tests assert formulas, thresholds, caps, exclusion rules and version strings. Run `npm test` (Vitest + server integration).
- Results are written only after validation succeeds; invalid input returns a typed error and is never partially persisted.
