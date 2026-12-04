import type { CompetencyLevel, GradeBand } from '../types';

export const APP_NAME = 'PROFUMES';
export const APP_SHORT_NAME = 'P';
export const APP_TAGLINE = 'From IT Student to IT Professional.';
export const APP_CAPSTONE =
  'PROFUMES: A Professional Profiling, Portfolio Development, and Résumé Management System for IT Students.';

/** Safe in both Vite (import.meta.env) and Node (server-side algorithm reuse). */
const viteEnv = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {});
export const DATA_MODE = (viteEnv.VITE_DATA_MODE === 'server' ? 'server' : 'static') as 'static' | 'server';

export const isStaticMode = DATA_MODE === 'static';

export const PROFICIENCY_LEVELS: { level: CompetencyLevel; label: string; short: string; description: string }[] = [
  { level: 0, label: 'Level 0 — Not Yet Demonstrated', short: 'Not yet demonstrated', description: 'No assessment result or evidence currently supports this competency.' },
  { level: 1, label: 'Level 1 — Beginner', short: 'Beginner', description: 'Recognises core terminology and can follow guided steps with support.' },
  { level: 2, label: 'Level 2 — Developing', short: 'Developing', description: 'Applies fundamentals to small, well-defined tasks with some guidance.' },
  { level: 3, label: 'Level 3 — Proficient', short: 'Proficient', description: 'Works independently on realistic tasks and explains decisions clearly.' },
  { level: 4, label: 'Level 4 — Advanced', short: 'Advanced', description: 'Designs solutions, handles ambiguity and mentors others in this domain.' },
];

export const LEVEL_THRESHOLDS: { level: CompetencyLevel; min: number }[] = [
  { level: 4, min: 85 },
  { level: 3, min: 65 },
  { level: 2, min: 45 },
  { level: 1, min: 25 },
  { level: 0, min: 0 },
];

export const CLASSIFICATION_BANDS = [
  { key: 'strong', label: 'Strong Alignment', min: 80, tone: 'success' as const },
  { key: 'good', label: 'Good Alignment', min: 65, tone: 'brand' as const },
  { key: 'developing', label: 'Developing Alignment', min: 45, tone: 'warning' as const },
  { key: 'needs', label: 'Needs Further Development', min: 0, tone: 'danger' as const },
];

export const DEFAULT_VALIDATION_WEIGHTS = {
  competency: 0.6,
  academic: 0.15,
  projects: 0.1,
  certifications: 0.1,
  interests: 0.05,
};

export const DEFAULT_GRADE_BANDS: GradeBand[] = [
  { min: 90, max: 100, label: 'Outstanding', remark: 'Excellent mastery of outcomes' },
  { min: 85, max: 89.99, label: 'Very Good', remark: 'Strong mastery of outcomes' },
  { min: 80, max: 84.99, label: 'Good', remark: 'Consistent performance' },
  { min: 75, max: 79.99, label: 'Satisfactory', remark: 'Meets minimum outcomes' },
  { min: 0, max: 74.99, label: 'Failed', remark: 'Does not meet outcomes' },
];

export const ALGORITHM_VERSIONS = {
  academic: 'academic-performance@1.0.0',
  competency: 'it-competency@1.0.0',
  careerMatch: 'career-match@1.0.0',
  careerValidation: 'career-validation@1.0.0',
  skillGap: 'skill-gap@1.0.0',
  development: 'development-progress@1.0.0',
  portfolio: 'portfolio-completion@1.0.0',
} as const;

export const PORTFOLIO_SECTIONS: { key: string; label: string; weight: number; requiresVerification?: boolean }[] = [
  { key: 'profile', label: 'Personal profile', weight: 10 },
  { key: 'summary', label: 'Professional summary', weight: 10 },
  { key: 'education', label: 'Educational background', weight: 10 },
  { key: 'competencies', label: 'Technical competencies', weight: 20 },
  { key: 'projects', label: 'Projects', weight: 20 },
  { key: 'certifications', label: 'Certifications', weight: 15 },
  { key: 'career', label: 'Career direction', weight: 10 },
  { key: 'softSkills', label: 'Soft skills', weight: 5 },
];

export const ASSESSMENT_LEVEL_RULES =
  'Domain percentage = Σ(question weight × normalised option score) ÷ Σ(question weight) × 100. Levels: 0–24.99 Not Yet Demonstrated, 25–44.99 Beginner, 45–64.99 Developing, 65–84.99 Proficient, 85–100 Advanced.';

export const DISCLAIMER =
  'PROFUMES alignment indicators are explainable, rule-based guidance computed from the records you enter. They are not a scientifically validated prediction of career success, and they never prevent you from choosing a career path.';

export const ACHIEVEMENT_CATEGORIES: {
  key: string;
  label: string;
  group: 'Awards' | 'Academic' | 'Experience' | 'Other';
}[] = [
  { key: 'award', label: 'Award', group: 'Awards' },
  { key: 'competition', label: 'Competition', group: 'Awards' },
  { key: 'recognition', label: 'Recognition', group: 'Awards' },
  { key: 'academic', label: 'Academic distinction', group: 'Academic' },
  { key: 'seminar', label: 'Seminar', group: 'Academic' },
  { key: 'workshop', label: 'Workshop', group: 'Academic' },
  { key: 'training', label: 'Training', group: 'Academic' },
  { key: 'internship', label: 'Internship', group: 'Experience' },
  { key: 'volunteer', label: 'Volunteer work', group: 'Experience' },
  { key: 'freelance', label: 'Freelance work', group: 'Experience' },
  { key: 'other', label: 'Other', group: 'Other' },
];

export const RESUME_LAYOUTS: { key: 'classic' | 'modern' | 'compact'; label: string; description: string }[] = [
  { key: 'classic', label: 'Classic', description: 'Single column, serif accents. Safest for academic and government applications.' },
  { key: 'modern', label: 'Modern', description: 'Two columns with an accent sidebar for skills and credentials.' },
  { key: 'compact', label: 'Compact', description: 'Dense one-page layout for early-career and internship applications.' },
];
