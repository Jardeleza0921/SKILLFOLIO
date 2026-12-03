import type {
  AlgorithmBreakdown,
  AssessmentResponse,
  CompetencyDomain,
  CompetencyLevel,
  DomainScore,
  Question,
  StudentCompetency,
} from '../types';
import { ALGORITHM_VERSIONS, ASSESSMENT_LEVEL_RULES, LEVEL_THRESHOLDS } from '../shared/constants';
import { clamp, round } from '../lib/utils';

/**
 * IT Competency Evaluation Algorithm — v1.0.0
 *
 * Scores structured assessment answers per competency domain, then keeps five
 * evidence categories distinct: self-declared, assessment-demonstrated,
 * project-supported, certification-supported and administrator-verified.
 * Self-declarations never raise the computed level on their own.
 */

export function levelFromPercentage(percentage: number): CompetencyLevel {
  const safe = clamp(percentage, 0, 100);
  for (const threshold of LEVEL_THRESHOLDS) {
    if (safe >= threshold.min) return threshold.level;
  }
  return 0;
}

export function levelLabel(level: number): string {
  return LEVEL_THRESHOLDS.find((entry) => entry.level === level)?.level.toString() ?? '0';
}

function normalizedQuestionScore(question: Question, selectedOptionIds: string[]): number {
  if (!question.options.length || selectedOptionIds.length === 0) return 0;
  const maxOptionScore = Math.max(...question.options.map((option) => option.score));
  if (maxOptionScore <= 0) return 0;
  const selected = question.options.filter((option) => selectedOptionIds.includes(option.id));
  if (selected.length === 0) return 0;
  if (question.type === 'multiple') {
    const allowed = selected.slice(0, Math.max(1, question.maxSelections));
    const total = allowed.reduce((sum, option) => sum + option.score, 0);
    return clamp(total / allowed.length / maxOptionScore, 0, 1);
  }
  const option = selected[0];
  return clamp(option.score / maxOptionScore, 0, 1);
}

export interface AssessmentScoringInput {
  questions: Question[];
  answers: Record<string, string[]>;
  domains: CompetencyDomain[];
  assessmentType?: 'pre' | 'post';
  attemptId?: string;
}

export interface AssessmentScoringResult {
  domainScores: DomainScore[];
  responses: AssessmentResponse[];
  overallScore: number;
  overallLevel: CompetencyLevel;
  breakdown: AlgorithmBreakdown;
  unanswered: string[];
}

export function scoreAssessment({
  questions,
  answers,
  domains,
  attemptId = 'attempt',
  assessmentType = 'pre',
}: AssessmentScoringInput): AssessmentScoringResult {
  const activeQuestions = questions.filter((question) => question.enabled);
  const responses: AssessmentResponse[] = [];
  const unanswered: string[] = [];

  const byDomain = new Map<string, { awarded: number; possible: number; answered: number; total: number }>();

  for (const question of activeQuestions) {
    const domain = byDomain.get(question.domainId) ?? { awarded: 0, possible: 0, answered: 0, total: 0 };
    domain.total += 1;
    domain.possible += question.weight;
    const selected = answers[question.id] ?? [];
    if (selected.length === 0) unanswered.push(question.id);
    const normalized = normalizedQuestionScore(question, selected);
    if (selected.length > 0) domain.answered += 1;
    domain.awarded += normalized * question.weight;

    responses.push({
      id: `${attemptId}-${question.id}`,
      attemptId,
      questionId: question.id,
      domainId: question.domainId,
      selectedOptionIds: selected,
      scoreAwarded: round(normalized * question.weight, 4),
      maxScore: question.weight,
      normalizedScore: round(normalized, 4),
    });
    byDomain.set(question.domainId, domain);
  }

  const domainScores: DomainScore[] = domains.map((domain) => {
    const entry = byDomain.get(domain.id) ?? { awarded: 0, possible: 0, answered: 0, total: 0 };
    const percentage = entry.possible > 0 ? round((entry.awarded / entry.possible) * 100, 2) : 0;
    return {
      domainId: domain.id,
      domainName: domain.name,
      awarded: round(entry.awarded, 4),
      possible: round(entry.possible, 4),
      percentage,
      level: levelFromPercentage(percentage),
      questionsAnswered: entry.answered,
      questionsTotal: entry.total,
    };
  });

  const totalAwarded = activeQuestions.reduce((sum, question) => {
    const normalized = normalizedQuestionScore(question, answers[question.id] ?? []);
    return sum + normalized * question.weight;
  }, 0);
  const totalPossible = activeQuestions.reduce((sum, question) => sum + question.weight, 0);
  const overallScore = totalPossible > 0 ? round((totalAwarded / totalPossible) * 100, 2) : 0;
  const assessedDomains = domainScores.filter((domain) => domain.questionsTotal > 0);
  const evidenceCount = responses.filter((response) => response.selectedOptionIds.length > 0).length;

  const breakdown: AlgorithmBreakdown = {
    algorithm: 'IT Competency Evaluation',
    version: ALGORITHM_VERSIONS.competency,
    summary: `${assessmentType === 'pre' ? 'Pre' : 'Post'}-assessment score ${overallScore}% across ${assessedDomains.length} assessed domain(s).`,
    steps: [
      {
        label: 'Questions scored',
        detail: `${evidenceCount} of ${activeQuestions.length} question(s) answered.`,
        value: evidenceCount,
      },
      { label: 'Domain formula', detail: ASSESSMENT_LEVEL_RULES },
      { label: 'Overall score', detail: 'Σ(normalised score × weight) ÷ Σ(weight) × 100', value: overallScore },
      {
        label: 'Evidence separated',
        detail: 'Assessment evidence is stored separately from self-declared, project, certification and administrator-verified evidence.',
      },
    ],
    assumptions: [
      'Unanswered questions score zero and are reported as unanswered.',
      'Multiple-choice questions average the selected option values, limited by the question selection cap.',
      'A single assessment is an indicator, not a permanent label of ability.',
    ],
  };

  return { domainScores, responses, overallScore, overallLevel: levelFromPercentage(overallScore), breakdown, unanswered };
}

export interface EvidenceInput {
  domains: CompetencyDomain[];
  assessmentDomainScores: DomainScore[];
  selfLevels: { domainId: string; level: CompetencyLevel }[];
  projectDomainIds: string[];
  certificationDomainIds: { domainId: string; verified: boolean }[];
  verifiedLevels: { domainId: string; level: CompetencyLevel }[];
  adminEvidenceDomainIds: string[];
}

export interface DerivedCompetency {
  domainId: string;
  selfLevel: CompetencyLevel;
  assessmentLevel: CompetencyLevel;
  projectLevel: CompetencyLevel;
  certificationLevel: CompetencyLevel;
  verifiedLevel: CompetencyLevel;
  computedLevel: CompetencyLevel;
  note: string;
}

/** Projects and certifications provide supporting evidence, capped at Proficient unless verified. */
export function projectLevelFor(count: number): CompetencyLevel {
  if (count <= 0) return 0;
  if (count === 1) return 2;
  return 3;
}

export function certificationLevelFor(verified: boolean): CompetencyLevel {
  return verified ? 3 : 2;
}

export function evaluateCompetencies({
  domains,
  assessmentDomainScores,
  selfLevels,
  projectDomainIds,
  certificationDomainIds,
  verifiedLevels,
  adminEvidenceDomainIds,
}: EvidenceInput): { competencies: DerivedCompetency[]; breakdown: AlgorithmBreakdown } {
  const competencies = domains.map((domain) => {
    const assessment = assessmentDomainScores.find((score) => score.domainId === domain.id);
    const selfLevel = selfLevels.find((entry) => entry.domainId === domain.id)?.level ?? 0;
    const projectCount = projectDomainIds.filter((id) => id === domain.id).length;
    const certs = certificationDomainIds.filter((entry) => entry.domainId === domain.id);
    const certLevel = certs.length
      ? (Math.max(...certs.map((entry) => certificationLevelFor(entry.verified))) as CompetencyLevel)
      : 0;
    const explicitVerified = verifiedLevels.find((entry) => entry.domainId === domain.id)?.level ?? 0;
    const adminEvidence = adminEvidenceDomainIds.includes(domain.id) ? 2 : 0;
    const verifiedLevel = Math.max(explicitVerified, adminEvidence) as CompetencyLevel;
    const assessmentLevel = (assessment?.level ?? 0) as CompetencyLevel;
    const projectLevel = projectLevelFor(projectCount);
    const computedLevel = Math.max(assessmentLevel, projectLevel, certLevel, verifiedLevel) as CompetencyLevel;

    return {
      domainId: domain.id,
      selfLevel,
      assessmentLevel,
      projectLevel,
      certificationLevel: certLevel,
      verifiedLevel,
      computedLevel,
      note:
        computedLevel === assessmentLevel && assessmentLevel > 0
          ? 'Assessment-demonstrated level is the strongest evidence.'
          : computedLevel === 0
            ? 'No evidence currently demonstrates this competency.'
            : 'Computed from the strongest supported evidence category.',
    };
  });

  const breakdown: AlgorithmBreakdown = {
    algorithm: 'Competency Evidence Aggregation',
    version: ALGORITHM_VERSIONS.competency,
    summary: 'Computed levels use the strongest supported evidence category per domain.',
    steps: [
      { label: 'Self-declared', detail: 'Recorded and displayed for comparison, never used to raise a computed level.' },
      { label: 'Assessment', detail: 'Objective questionnaire score mapped through the level thresholds.' },
      { label: 'Project evidence', detail: '1 related project → Developing; 2+ related projects → Proficient.' },
      { label: 'Certification evidence', detail: 'Unverified certificate → Developing; verified certificate → Proficient.' },
      { label: 'Administrator verification', detail: 'Verified practical evidence can raise a domain to its recorded level.' },
    ],
    assumptions: [
      'Computed level = highest supported evidence category, not the average of declarations.',
      'Evidence is stored with its source so it can be audited.',
    ],
  };

  return { competencies, breakdown };
}

/** Baseline versus latest demonstrated result for development progress. */
export function compareAssessmentProgress(
  baseline: DomainScore[],
  latest: DomainScore[],
): { domainId: string; baselineLevel: CompetencyLevel; latestLevel: CompetencyLevel; delta: number }[] {
  return latest.map((entry) => {
    const before = baseline.find((score) => score.domainId === entry.domainId);
    const baselineLevel = (before?.level ?? 0) as CompetencyLevel;
    return {
      domainId: entry.domainId,
      baselineLevel,
      latestLevel: entry.level,
      delta: entry.level - baselineLevel,
    };
  });
}

export function toStudentCompetency(
  studentId: string,
  derived: DerivedCompetency,
  id: string,
  timestamp: string,
): StudentCompetency {
  return {
    id,
    studentId,
    domainId: derived.domainId,
    selfLevel: derived.selfLevel,
    assessmentLevel: derived.assessmentLevel,
    projectLevel: derived.projectLevel,
    certificationLevel: derived.certificationLevel,
    verifiedLevel: derived.verifiedLevel,
    computedLevel: derived.computedLevel,
    updatedAt: timestamp,
  };
}
