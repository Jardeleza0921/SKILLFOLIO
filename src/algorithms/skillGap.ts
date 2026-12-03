import type { CareerRequirement, CareerRole, CompetencyDomain, CompetencyLevel, StudentCompetency } from '../types';
import { ALGORITHM_VERSIONS } from '../shared/constants';
import { round } from '../lib/utils';

/**
 * Skill Gap Algorithm — v1.0.0
 *
 * Compares evidenced competency levels with the minimum proficiency required by
 * a career. Priority blends the size of the gap with the requirement weight so
 * the most consequential gaps surface first.
 */

export interface GapEntry {
  domainId: string;
  domainName: string;
  currentLevel: CompetencyLevel;
  requiredLevel: CompetencyLevel;
  gap: number;
  weight: number;
  priority: 'high' | 'medium' | 'low';
  met: boolean;
  message: string;
}

export interface SkillGapResult {
  gaps: GapEntry[];
  met: GapEntry[];
  missingSkills: GapEntry[];
  insufficient: GapEntry[];
  readiness: number;
  breakdown: { algorithm: string; version: string; summary: string; steps: { label: string; detail: string }[]; assumptions: string[] };
  algorithmVersion: string;
}

export function computeSkillGaps(
  _studentId: string,
  career: CareerRole,
  requirements: CareerRequirement[],
  competencies: StudentCompetency[],
  domains: CompetencyDomain[],
): SkillGapResult {
  const careerRequirements = requirements.filter((requirement) => requirement.careerId === career.id);
  const gaps: GapEntry[] = careerRequirements.map((requirement) => {
    const competence = competencies.find((entry) => entry.domainId === requirement.domainId);
    const currentLevel = (competence?.computedLevel ?? 0) as CompetencyLevel;
    const requiredLevel = requirement.minLevel as CompetencyLevel;
    const gap = Math.max(0, requiredLevel - currentLevel);
    const priorityScore = gap * requirement.weight;
    return {
      domainId: requirement.domainId,
      domainName: domains.find((domain) => domain.id === requirement.domainId)?.name ?? requirement.domainId,
      currentLevel,
      requiredLevel,
      gap,
      weight: requirement.weight,
      priority: priorityScore >= 0.5 ? 'high' : priorityScore >= 0.2 ? 'medium' : 'low',
      met: gap === 0,
      message:
        gap === 0
          ? `Level ${currentLevel} meets the required level ${requiredLevel}.`
          : currentLevel === 0
            ? `No evidence yet; level ${requiredLevel} is required.`
            : `Current level ${currentLevel} is ${gap} level(s) below the required level ${requiredLevel}.`,
    };
  });

  const met = gaps.filter((entry) => entry.met);
  const unmet = gaps.filter((entry) => !entry.met);
  const readiness = careerRequirements.length
    ? round((met.length / careerRequirements.length) * 100, 2)
    : 0;

  return {
    gaps,
    met,
    missingSkills: unmet.filter((entry) => entry.currentLevel === 0),
    insufficient: unmet.filter((entry) => entry.currentLevel > 0),
    readiness,
    breakdown: {
      algorithm: 'Skill Gap Analysis',
      version: ALGORITHM_VERSIONS.skillGap,
      summary: `${unmet.length} gap(s) identified for ${career.title}; ${met.length} requirement(s) already met.`,
      steps: [
        { label: 'Requirements compared', detail: `${careerRequirements.length} competency requirement(s).` },
        { label: 'Priority rule', detail: 'priorityScore = level gap × requirement weight (high ≥ 0.5, medium ≥ 0.2).' },
        { label: 'Readiness', detail: `${met.length} ÷ ${careerRequirements.length} requirements met = ${readiness}%.` },
      ],
      assumptions: [
        'A requirement is met when the evidenced level is at least the required level.',
        'Zero evidence means "not yet demonstrated", not "incapable".',
      ],
    },
    algorithmVersion: ALGORITHM_VERSIONS.skillGap,
  };
}
