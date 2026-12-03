# SkillFolio system diagrams

These diagrams describe the implemented flows: React portals → shared `DataAdapter` → static local storage or the Express/SQLite API → shared algorithms → persisted results.

## Context (Level 0 DFD)

```mermaid
flowchart LR
  Student[IT student] -->|profile, grades, answers, projects, certifications, career choice| S[(SkillFolio)]
  Admin[Administrator] -->|questionnaires, frameworks, reviews, support replies, settings| S
  S -->|averages, competency levels, alignment guidance, gaps, development plan, portfolio, resume| Student
  S -->|analytics, verification queue, audit log, reports| Admin
  S -->|published portfolio only when enabled| Public[Public portfolio visitor]
```

**External entities:** student, administrator, public portfolio visitor.
**Process:** one system boundary with two storage modes (browser local storage or SQLite plus uploads).

## Level 1 DFD

```mermaid
flowchart TB
  subgraph Client["Browser — React 18 + Vite"]
    UI[Student & admin pages]
    ADP[DataAdapter]
    ALG[Shared algorithms]
    UI --> ADP
    UI --> ALG
  end

  subgraph P1["1. Authenticate & authorise"]
    AUTH[Session, role, account status]
  end
  subgraph P2["2. Manage academic records"]
    ACA[Grades, policy, averages]
  end
  subgraph P3["3. Assess competency"]
    ASM[Questionnaire versions, scoring, evidence]
  end
  subgraph P4["4. Build portfolio"]
    POR[Projects, certifications, visibility, resume]
  end
  subgraph P5["5. Validate career"]
    CAR[Requirements, match, validation, gaps]
  end
  subgraph P6["6. Guide development"]
    DEV[Plans, activities, checks, post-assessment]
  end
  subgraph P7["7. Administer"]
    ADM[Students, reviews, reports, support, logs]
  end

  D1[(D1 Users, sessions, profiles)]
  D2[(D2 Academic records)]
  D3[(D3 Questionnaires, attempts, competencies)]
  D4[(D4 Projects, certifications, portfolio)]
  D5[(D5 Careers, preferences, validations, gaps)]
  D6[(D6 Plans, activities, progress)]
  D7[(D7 Support, logs, settings)]
  FILES[(Uploads storage)]

  ADP -->|credentials| P1
  P1 --> D1
  ADP -->|grade records| P2
  P2 --> D2
  ADP -->|answers, evidence| P3
  P3 --> D3
  ADP -->|portfolio records| P4
  P4 --> D4
  P4 -->|attachments| FILES
  ADP -->|career choice| P5
  P5 --> D5
  P5 -->|gaps| P6
  P6 --> D6
  ADP -->|admin actions| P7
  P7 --> D7
  D1 -->|verified profile| P2
  D3 -->|competency levels| P5
  D4 -->|verified certifications & projects| P5
  D5 -->|validation result| P6
  D6 -->|post-assessment| P3
```

Data stores D1–D7 correspond to the table groups in [database.md](database.md). In static mode the same stores are collections inside `localStorage["skillfolio.static.v1"]`, and the uploads store is replaced by size-limited inline data URLs.

## System flowchart — student journey

```mermaid
flowchart TD
  A([Visit SkillFolio]) --> B{Account?}
  B -- No --> C[Register as student]
  C --> D[Set up profile]
  B -- Yes --> E[Sign in]
  D --> E
  E --> F{Profile complete?}
  F -- No --> D
  F -- Yes --> G[Add academic years, semesters and grades]
  G --> H[Take pre-assessment]
  H --> I[Competency profile with separated evidence]
  I --> J[Document projects and certifications]
  J --> K[Explore and compare careers]
  K --> L[Select preferred career]
  L --> M[Run career validation]
  M --> N[Review alignment factors and skill gaps]
  N --> O[Generate development plan]
  O --> P[Work foundation, core, advanced activities]
  P --> Q{Knowledge check passed and evidence accepted, or post-assessment?}
  Q -- No --> P
  Q -- Yes --> R[Competency level credited]
  R --> S[Take post-assessment]
  S --> T[Re-run validation]
  T --> U[Build portfolio, preview resume and print/PDF]
  U --> V{Server mode and student chooses to publish?}
  V -- Yes --> W[Public portfolio link]
  V -- No --> X([Private portfolio])
  N --> L
  M --> L
```

The student can revisit any module. Selecting a career is always allowed, regardless of the validation classification.

## Administrator flow

```mermaid
flowchart LR
  A[Admin signs in] --> B[Dashboard metrics]
  B --> C[Manage students and accounts]
  B --> D[Academic setup and grade verification]
  B --> E[Questionnaire lifecycle]
  E --> E1[Draft] --> E2[Technical review] --> E3[Validation review] --> E4[Approved] --> E5[Published immutable version]
  E5 --> E6[Archive old version]
  B --> F[Competency framework]
  B --> G[Careers and requirements]
  B --> H[Certification queue]
  B --> I[Development activities]
  B --> J[Reports and CSV exports]
  B --> K[Support queue]
  B --> L[Activity log]
  B --> M[System settings and validation weights]
  H -->|verify or reject with notes| N[Competency and portfolio update]
  I -->|review evidence| N
```

## Use-case diagram

```mermaid
flowchart LR
  Student((Student))
  Admin((Administrator))
  Visitor((Public visitor))

  subgraph SkillFolio
    UC1[Register / sign in]
    UC2[Manage profile]
    UC3[Record grades and view averages]
    UC4[Take pre/post assessment]
    UC5[View competency profile]
    UC6[Manage projects]
    UC7[Submit certifications & achievements]
    UC8[Explore and compare careers]
    UC9[Select preferred career]
    UC10[Validate career choice]
    UC11[Review skill gaps]
    UC12[Follow development plan]
    UC13[Submit activity evidence & check]
    UC14[Build portfolio and resume]
    UC15[Print / export PDF]
    UC16[Publish portfolio]
    UC17[Submit support request]
    UC18[Manage students & accounts]
    UC19[Configure academics & grading]
    UC20[Author & publish questionnaires]
    UC21[Verify grades]
    UC22[Verify certifications]
    UC23[Manage competency framework]
    UC24[Manage careers & weights]
    UC25[Manage development activities]
    UC26[View analytics & reports]
    UC27[Answer support requests]
    UC28[Review audit log]
    UC29[Configure system settings]
    UC30[View public portfolio]
  end

  Student --> UC1
  Student --> UC2
  Student --> UC3
  Student --> UC4
  Student --> UC5
  Student --> UC6
  Student --> UC7
  Student --> UC8
  Student --> UC9
  Student --> UC10
  Student --> UC11
  Student --> UC12
  Student --> UC13
  Student --> UC14
  Student --> UC15
  Student --> UC16
  Student --> UC17

  Admin --> UC18
  Admin --> UC19
  Admin --> UC20
  Admin --> UC21
  Admin --> UC22
  Admin --> UC23
  Admin --> UC24
  Admin --> UC25
  Admin --> UC26
  Admin --> UC27
  Admin --> UC28
  Admin --> UC29

  Visitor --> UC30
  UC16 -.->|requires published slug, server mode| UC30
```

## State transitions

**Questionnaire:** `draft → technical_review → validation_review → approved → published → archived`. Publishing requires an approved version, creates an immutable snapshot, and archives the previous published version. Attempts keep their original `versionId`.

**Certification:** `pending → verified` or `pending → rejected`; `verified` records may later be marked `expired`. Students may edit a rejected record, which returns it to `pending`. A verified record cannot be silently re-verified without a new review entry.

**Account:** `active ⇄ suspended`. Suspension prevents new sessions but preserves records.

**Development activity:** `pending → in_progress → completed`, where `completed` requires demonstrated improvement from a passed knowledge check plus evidence or a linked post-assessment.
