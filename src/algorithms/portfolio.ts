import type {
  AlgorithmBreakdown,
  Certification,
  PortfolioSettings,
  Project,
  StudentProfile,
  StudentCompetency,
  CareerPreference,
  CareerRole,
} from '../types';
import { ALGORITHM_VERSIONS, PORTFOLIO_SECTIONS } from '../shared/constants';
import { round } from '../lib/utils';

/**
 * Portfolio Completion Algorithm — v1.0.0
 *
 * Section weights are configurable via PORTFOLIO_SECTIONS. A section is complete
 * when its actual completion requirement is met; "awaiting evidence" is reported
 * separately so unverified claims never count as complete.
 */

export interface PortfolioCompletionInput {
  profile: StudentProfile | null;
  competencies: StudentCompetency[];
  projects: Project[];
  certifications: Certification[];
  preference: CareerPreference | null;
  career: CareerRole | null;
  settings: PortfolioSettings | null;
  sectionWeights?: { key: string; label: string; weight: number }[];
}

export interface PortfolioSectionState {
  key: string;
  label: string;
  weight: number;
  complete: boolean;
  awaitingEvidence: boolean;
  detail: string;
}

export interface PortfolioCompletionResult {
  percent: number;
  sections: PortfolioSectionState[];
  completeCount: number;
  totalCount: number;
  breakdown: AlgorithmBreakdown;
  algorithmVersion: string;
}

export function computePortfolioCompletion(input: PortfolioCompletionInput): PortfolioCompletionResult {
  const weights = input.sectionWeights ?? PORTFOLIO_SECTIONS.map((section) => ({
    key: section.key,
    label: section.label,
    weight: section.weight,
  }));
  const visible = input.settings?.sectionVisibility ?? {};

  const evidenced = input.competencies.filter((competency) => competency.computedLevel > 0);
  const completedProjects = input.projects.filter((project) => project.status === 'completed');
  const verifiedCerts = input.certifications.filter((certification) => certification.status === 'verified');
  const pendingCerts = input.certifications.filter((certification) => certification.status === 'pending');

  const states: PortfolioSectionState[] = weights.map((section) => {
    let complete = false;
    let awaitingEvidence = false;
    let detail = '';

    switch (section.key) {
      case 'profile':
        complete = Boolean(
          input.profile?.firstName &&
            input.profile?.lastName &&
            input.profile?.contactEmail &&
            input.profile?.course &&
            input.profile?.institution,
        );
        detail = complete ? 'Core personal and education details are present.' : 'Add name, contact email, institution and course.';
        break;
      case 'summary':
        complete = Boolean(input.profile?.professionalSummary && input.profile.professionalSummary.trim().length >= 60);
        detail = complete ? 'Professional summary meets the 60-character minimum.' : 'Write a professional summary of at least 60 characters.';
        break;
      case 'education':
        complete = Boolean(input.profile?.academicHistory && input.profile.academicHistory.trim().length > 10);
        detail = complete ? 'Academic history recorded.' : 'Describe your academic background.';
        break;
      case 'competencies':
        complete = evidenced.length >= 3;
        detail = complete
          ? `${evidenced.length} domains have demonstrated competency evidence.`
          : `Evidence exists for ${evidenced.length} of the 3 required competency domains.`;
        break;
      case 'projects':
        complete = completedProjects.length >= 1;
        awaitingEvidence = input.projects.some((project) => project.status !== 'completed');
        detail = complete
          ? `${completedProjects.length} completed project(s) available for the portfolio.`
          : 'Add at least one completed project with a description and contribution.';
        break;
      case 'certifications':
        complete = verifiedCerts.length >= 1;
        awaitingEvidence = pendingCerts.length > 0;
        detail = complete
          ? `${verifiedCerts.length} verified certification(s) can be shown.`
          : pendingCerts.length > 0
            ? `${pendingCerts.length} certification(s) are awaiting administrator verification.`
            : 'Submit at least one certification for verification.';
        break;
      case 'career':
        complete = Boolean(input.preference && input.career);
        detail = complete ? `Career direction set to ${input.career?.title}.` : 'Select a preferred career to complete this section.';
        break;
      case 'softSkills':
        complete = (input.profile?.softSkills?.length ?? 0) >= 3;
        detail = complete ? 'At least three soft skills listed.' : 'List at least three soft skills.';
        break;
      default:
        complete = false;
        detail = 'Unknown section.';
    }

    if (visible[section.key] === false) {
      complete = false;
      detail = `${detail} (hidden from the public portfolio by your settings)`;
    }

    return { ...section, complete, awaitingEvidence, detail };
  });

  const totalWeight = states.reduce((total, section) => total + section.weight, 0) || 1;
  const percent = round(
    (states.filter((section) => section.complete).reduce((total, section) => total + section.weight, 0) / totalWeight) * 100,
    2,
  );

  return {
    percent,
    sections: states,
    completeCount: states.filter((section) => section.complete).length,
    totalCount: states.length,
    breakdown: {
      algorithm: 'Portfolio Completion',
      version: ALGORITHM_VERSIONS.portfolio,
      summary: `${states.filter((section) => section.complete).length} of ${states.length} portfolio sections complete (${percent}%).`,
      steps: [
        { label: 'Formula', detail: 'Σ(completed section weights) ÷ Σ(all section weights) × 100.' },
        { label: 'Verification', detail: 'Certifications and evidence only count when verified.' },
        { label: 'Visibility', detail: 'Sections hidden by the student do not count toward completion.' },
      ],
      assumptions: [
        'Completion requirements are explicit per section and documented in docs/algorithms.md.',
        'Awaiting-evidence sections are reported separately from incomplete sections.',
      ],
    },
    algorithmVersion: ALGORITHM_VERSIONS.portfolio,
  };
}
