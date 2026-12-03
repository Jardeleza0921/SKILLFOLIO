import type {
  AlgorithmBreakdown,
  CareerRequirement,
  CareerRole,
  Certification,
  CompetencyDomain,
  Project,
  StudentCompetency,
  ValidationFactor,
} from '../types';
import type { AcademicResult } from './academic';
import { ALGORITHM_VERSIONS, DISCLAIMER } from '../shared/constants';
import { clamp, round } from '../lib/utils';
import { matchCareer, classificationFor, type CareerMatchResult } from './careerMatch';
import { computeSkillGaps, type SkillGapResult } from './skillGap';

/**
 * Career Choice Validation Algorithm — v1.0.0
 *
 * Combines competency alignment (dominant factor) with academic support,
 * practical project evidence, certification evidence and stated interests.
 * Every factor is returned with its weight, score and contribution so the
 * student can see exactly what raised or lowered the result.
 */

export interface ValidationInput {
  studentId: string;
  career: CareerRole;
  requirements: CareerRequirement[];
  competencies: StudentCompetency[];
  domains: CompetencyDomain[];
  academic: AcademicResult;
  projects: Project[];
  certifications: Certification[];
  careerInterests: string[];
  weights: { competency: number; academic: number; projects: number; certifications: number; interests: number };
}

export interface CareerValidationOutput {
  score: number;
  classification: string;
  factors: ValidationFactor[];
  match: CareerMatchResult;
  gaps: SkillGapResult;
  breakdown: AlgorithmBreakdown;
  algorithmVersion: string;
}

function factor(
  key: string,
  label: string,
  weight: number,
  score: number,
  detail: string,
  status: ValidationFactor['status'],
): ValidationFactor {
  return {
    key,
    label,
    weight,
    score: round(clamp(score, 0, 100), 2),
    contribution: round((clamp(score, 0, 100) / 100) * weight * 100, 2),
    detail,
    status,
  };
}

export function validateCareer(input: ValidationInput): CareerValidationOutput {
  const match = matchCareer(input.career, input.requirements, input.competencies, input.domains);
  const gaps = computeSkillGaps(input.studentId, input.career, input.requirements, input.competencies, input.domains);
  const weights = input.weights;
  const weightTotal =
    weights.competency + weights.academic + weights.projects + weights.certifications + weights.interests || 1;

  const competencyScore = match.score;

  const academicScore = input.academic.cumulativeAverage === null ? 0 : clamp(input.academic.cumulativeAverage, 0, 100);
  const academicFactor = factor(
    'academic',
    'Academic support',
    weights.academic / weightTotal,
    academicScore,
    input.academic.cumulativeAverage === null
      ? 'No verified academic average yet, so this factor contributes 0 and is reported as missing.'
      : `Verified cumulative average of ${input.academic.cumulativeAverage} supports the direction; grades contextualise but do not decide suitability.`,
    input.academic.cumulativeAverage === null ? 'gap' : academicScore >= 80 ? 'strength' : 'neutral',
  );

  const completedProjects = input.projects.filter((project) => project.status === 'completed');
  const relevantProjects = input.projects.filter(
    (project) =>
      project.status === 'completed' &&
      (project.domainIds ?? []).some((domainId) =>
        input.career.id ? match.contributions.some((entry) => entry.domainId === domainId) : false,
      ),
  );
  const projectScore = completedProjects.length === 0 ? 0 : clamp((relevantProjects.length / completedProjects.length) * 100, 0, 100);
  const projectFactor = factor(
    'projects',
    'Practical evidence',
    weights.projects / weightTotal,
    projectScore,
    completedProjects.length === 0
      ? 'No completed projects yet.'
      : `${relevantProjects.length} of ${completedProjects.length} completed project(s) map to this career's competency domains.`,
    completedProjects.length === 0 ? 'gap' : relevantProjects.length > 0 ? 'strength' : 'neutral',
  );

  const verifiedCertifications = input.certifications.filter((certification) => certification.status === 'verified');
  const relevantCertifications = verifiedCertifications.filter((certification) =>
    (certification.domainIds ?? []).some((domainId) => match.contributions.some((entry) => entry.domainId === domainId)),
  );
  const certScore =
    input.certifications.length === 0
      ? 0
      : clamp(
          (verifiedCertifications.length / input.certifications.length) * 70 +
            (relevantCertifications.length ? 30 : 0),
          0,
          100,
        );
  const certificationFactor = factor(
    'certifications',
    'Certification evidence',
    weights.certifications / weightTotal,
    certScore,
    input.certifications.length === 0
      ? 'No certification records submitted yet.'
      : `${verifiedCertifications.length} verified of ${input.certifications.length} submitted; ${relevantCertifications.length} relevant to this career.`,
    verifiedCertifications.length === 0 ? 'gap' : 'strength',
  );

  const interestText = input.careerInterests.map((interest) => interest.toLowerCase());
  const careerTokens = [input.career.title, ...input.career.technologies, input.career.code].map((token) =>
    token.toLowerCase(),
  );
  const interestMatch = interestText.some((interest) =>
    careerTokens.some((token) => interest.includes(token) || token.includes(interest)),
  );
  const interestsFactor = factor(
    'interests',
    'Stated interest',
    weights.interests / weightTotal,
    input.careerInterests.length === 0 ? 0 : interestMatch ? 100 : 40,
    input.careerInterests.length === 0
      ? 'No career interests recorded in the profile.'
      : interestMatch
        ? 'Your recorded interests explicitly mention this career area.'
        : 'Your recorded interests do not explicitly mention this career; interest can grow with exposure.',
    input.careerInterests.length === 0 ? 'gap' : interestMatch ? 'strength' : 'neutral',
  );

  const competencyFactor = factor(
    'competency',
    'Competency alignment',
    weights.competency / weightTotal,
    competencyScore,
    match.missingEvidence.length
      ? `${competencyScore}% alignment; ${match.missingEvidence.length} required domain(s) still lack evidence.`
      : `${competencyScore}% alignment across all required competency domains.`,
    competencyScore >= 65 ? 'strength' : competencyScore >= 45 ? 'neutral' : 'gap',
  );

  const factors = [competencyFactor, academicFactor, projectFactor, certificationFactor, interestsFactor];
  const score = round(factors.reduce((total, entry) => total + (entry.score / 100) * entry.weight * 100, 0), 2);

  const breakdown: AlgorithmBreakdown = {
    algorithm: 'Career Choice Validation',
    version: ALGORITHM_VERSIONS.careerValidation,
    summary: `${input.career.title} validation score ${score}% (${classificationFor(score)}).`,
    steps: factors.map((entry) => ({
      label: entry.label,
      detail: `${entry.detail} Weight ${(entry.weight * 100).toFixed(0)}%, factor score ${entry.score}%, contribution ${entry.contribution.toFixed(2)} points.`,
      value: entry.contribution,
    })),
    assumptions: [
      'Competency alignment is deliberately dominant; grades support the evaluation but do not decide it.',
      'Missing evidence contributes zero to its factor and is reported instead of being hidden.',
      DISCLAIMER,
      'The student may keep this career regardless of the classification.',
    ],
  };

  return {
    score,
    classification: classificationFor(score),
    factors,
    match,
    gaps,
    breakdown,
    algorithmVersion: ALGORITHM_VERSIONS.careerValidation,
  };
}
