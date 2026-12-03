import type {
  AlgorithmBreakdown,
  CareerRequirement,
  CareerRole,
  CompetencyDomain,
  CompetencyLevel,
  StudentCompetency,
} from '../types';
import { ALGORITHM_VERSIONS, CLASSIFICATION_BANDS } from '../shared/constants';
import { clamp, round } from '../lib/utils';

/**
 * Career Matching Algorithm — v1.0.0
 *
 * Weighted comparison between a student's evidenced competency levels and the
 * competency requirements of an IT career role.
 *
 * For each requirement:
 *   attainedRatio = min(studentLevel, requiredLevel) / requiredLevel
 *   contribution  = requirementWeight × attainedRatio
 * Overall match   = Σ(contribution) ÷ Σ(weights) × 100
 *
 * Missing evidence is treated as level 0 but is explicitly flagged and counted,
 * never silently equated with "cannot do this".
 */

export interface MatchContribution {
  domainId: string;
  domainName: string;
  weight: number;
  requiredLevel: CompetencyLevel;
  studentLevel: CompetencyLevel;
  attainedRatio: number;
  contribution: number;
  missingEvidence: boolean;
  status: 'met' | 'partial' | 'missing';
}

export interface CareerMatchResult {
  careerId: string;
  careerTitle: string;
  score: number;
  classification: string;
  contributions: MatchContribution[];
  missingEvidence: MatchContribution[];
  weakest: MatchContribution[];
  strongest: MatchContribution[];
  breakdown: AlgorithmBreakdown;
  algorithmVersion: string;
}

export function classificationFor(score: number): string {
  const band = [...CLASSIFICATION_BANDS].sort((a, b) => b.min - a.min).find((entry) => score >= entry.min);
  return band?.label ?? 'Needs Further Development';
}

export function classificationTone(score: number): 'success' | 'brand' | 'warning' | 'danger' {
  return CLASSIFICATION_BANDS.find((band) => score >= band.min)?.tone ?? 'danger';
}

export function matchCareer(
  career: CareerRole,
  requirements: CareerRequirement[],
  competencies: StudentCompetency[],
  domains: CompetencyDomain[],
): CareerMatchResult {
  const careerRequirements = requirements.filter((requirement) => requirement.careerId === career.id);
  const totalWeight = careerRequirements.reduce((total, requirement) => total + requirement.weight, 0) || 1;

  const contributions: MatchContribution[] = careerRequirements.map((requirement) => {
    const competence = competencies.find((entry) => entry.domainId === requirement.domainId);
    const studentLevel = (competence?.computedLevel ?? 0) as CompetencyLevel;
    const requiredLevel = Math.max(1, requirement.minLevel) as CompetencyLevel;
    const hasEvidence =
      studentLevel > 0 ||
      Boolean(competence && (competence.assessmentLevel > 0 || competence.projectLevel > 0 || competence.certificationLevel > 0));
    const attainedRatio = clamp(studentLevel / requiredLevel, 0, 1);
    return {
      domainId: requirement.domainId,
      domainName: domains.find((domain) => domain.id === requirement.domainId)?.name ?? requirement.domainId,
      weight: requirement.weight,
      requiredLevel,
      studentLevel,
      attainedRatio: round(attainedRatio, 4),
      contribution: round(attainedRatio * requirement.weight, 4),
      missingEvidence: !hasEvidence,
      status: studentLevel >= requiredLevel ? 'met' : studentLevel > 0 ? 'partial' : 'missing',
    };
  });

  const score = round((contributions.reduce((total, entry) => total + entry.contribution, 0) / totalWeight) * 100, 2);
  const missingEvidence = contributions.filter((entry) => entry.missingEvidence);
  const sortedByRatio = [...contributions].sort((a, b) => a.attainedRatio - b.attainedRatio);

  const breakdown: AlgorithmBreakdown = {
    algorithm: 'Career Matching',
    version: ALGORITHM_VERSIONS.careerMatch,
    summary: `${career.title} alignment ${score}% (${classificationFor(score)}).`,
    steps: [
      { label: 'Requirements', detail: `${contributions.length} weighted competency requirement(s) evaluated.` },
      {
        label: 'Formula',
        detail: 'Σ(weight × min(student level ÷ required level, 1)) ÷ Σ(weight) × 100.',
      },
      {
        label: 'Strongest alignment',
        detail: contributions.length
          ? `${[...contributions].sort((a, b) => b.attainedRatio - a.attainedRatio)[0].domainName} contributes the most.`
          : 'No requirements configured for this career.',
      },
      {
        label: 'Missing evidence',
        detail: missingEvidence.length
          ? `${missingEvidence.map((entry) => entry.domainName).join(', ')} have no evidence yet and are treated as level 0 for this indicator.`
          : 'Evidence exists for every required competency domain.',
      },
    ],
    assumptions: [
      'A missing competency score is treated as level 0 for the indicator, and is explicitly reported.',
      'Levels beyond the requirement are capped so extra strength cannot hide another gap.',
      'The percentage is an explainable alignment indicator, not a prediction of hiring outcomes.',
    ],
  };

  return {
    careerId: career.id,
    careerTitle: career.title,
    score,
    classification: classificationFor(score),
    contributions,
    missingEvidence,
    weakest: sortedByRatio.filter((entry) => entry.status !== 'met').slice(0, 3),
    strongest: [...contributions].sort((a, b) => b.attainedRatio - a.attainedRatio).slice(0, 3),
    breakdown,
    algorithmVersion: ALGORITHM_VERSIONS.careerMatch,
  };
}
