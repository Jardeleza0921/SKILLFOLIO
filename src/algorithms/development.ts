import type {
  AlgorithmBreakdown,
  CompetencyLevel,
  DevelopmentActivity,
  DevelopmentStatus,
  PostAssessmentResult,
} from '../types';
import { ALGORITHM_VERSIONS } from '../shared/constants';
import { clamp, round } from '../lib/utils';

/**
 * Development Progress Algorithm — v1.0.0
 *
 * Measures demonstrated improvement. Marking an activity complete only counts
 * toward plan progress; a competency level is only credited when a knowledge
 * check is passed (≥ 70%) or practical evidence plus a post-assessment result
 * demonstrates the higher level.
 */

export interface ActivityCompletionInput {
  activity: Pick<DevelopmentActivity, 'id' | 'domainId' | 'knowledgeCheck' | 'evidenceRequirements' | 'tier'>;
  knowledgeCheckAnswers?: number[];
  evidenceUrl?: string | null;
  reflection?: string | null;
  baselineLevel: CompetencyLevel;
  postAssessmentLevel?: CompetencyLevel | null;
}

export interface ActivityCompletionResult {
  knowledgeCheckScore: number | null;
  knowledgeCheckPassed: boolean;
  evidenceAccepted: boolean;
  creditedLevel: CompetencyLevel;
  improvementDemonstrated: boolean;
  status: DevelopmentStatus;
  progressPct: number;
  notes: string[];
  postAssessment?: PostAssessmentResult;
  algorithmVersion: string;
}

export function scoreKnowledgeCheck(
  activity: Pick<DevelopmentActivity, 'knowledgeCheck'>,
  answers: number[] | undefined,
): { score: number | null; passed: boolean } {
  if (!activity.knowledgeCheck) return { score: null, passed: false };
  const options = activity.knowledgeCheck.options.length;
  if (!answers || answers.length === 0) return { score: 0, passed: false };
  const correct = answers.filter((answer) => answer === activity.knowledgeCheck?.correctIndex).length;
  const score = round((correct / Math.max(1, answers.length)) * 100, 2);
  return { score, passed: score >= 70 && options > 0 };
}

export function evaluateActivityCompletion(input: ActivityCompletionInput): ActivityCompletionResult {
  const { score, passed } = scoreKnowledgeCheck(input.activity, input.knowledgeCheckAnswers);
  const evidenceAccepted = Boolean(input.evidenceUrl && input.reflection && input.reflection.trim().length >= 20);
  const postLevel = input.postAssessmentLevel ?? null;
  const demonstrated =
    postLevel !== null && postLevel > input.baselineLevel
      ? postLevel
      : passed && evidenceAccepted
        ? (Math.min(4, input.baselineLevel + 1) as CompetencyLevel)
        : input.baselineLevel;

  const improvementDemonstrated = demonstrated > input.baselineLevel;
  const progressPct = improvementDemonstrated ? 100 : passed || evidenceAccepted ? 75 : 40;
  const status: DevelopmentStatus = improvementDemonstrated && (passed || postLevel !== null) ? 'completed' : 'in_progress';

  const notes: string[] = [];
  if (!input.activity.knowledgeCheck) notes.push('This activity has no knowledge check; evidence and a post-assessment are required to credit a level.');
  else if (!passed) notes.push(`Knowledge check score ${score ?? 0}% is below the 70% pass mark.`);
  if (!input.evidenceUrl) notes.push('No practical evidence link was provided.');
  if (!input.reflection || input.reflection.trim().length < 20) notes.push('A reflection of at least 20 characters is required.');
  if (postLevel === null) notes.push('No post-assessment result is linked; credit is limited to one level above baseline.');
  if (!improvementDemonstrated) notes.push('Completion is recorded, but no competency improvement has been demonstrated yet.');

  return {
    knowledgeCheckScore: score,
    knowledgeCheckPassed: passed,
    evidenceAccepted,
    creditedLevel: demonstrated,
    improvementDemonstrated,
    status,
    progressPct,
    notes,
    algorithmVersion: ALGORITHM_VERSIONS.development,
  };
}

export function computeDevelopmentProgress(activities: DevelopmentActivity[]): {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  percent: number;
  byTier: Record<string, { total: number; completed: number }>;
  breakdown: AlgorithmBreakdown;
} {
  const total = activities.length;
  const completed = activities.filter((activity) => activity.status === 'completed').length;
  const inProgress = activities.filter((activity) => activity.status === 'in_progress').length;
  const pending = total - completed - inProgress;
  const byTier: Record<string, { total: number; completed: number }> = {};
  for (const activity of activities) {
    const entry = byTier[activity.tier] ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (activity.status === 'completed') entry.completed += 1;
    byTier[activity.tier] = entry;
  }
  const percent = total ? round(clamp((completed / total) * 100, 0, 100), 2) : 0;
  return {
    total,
    pending,
    inProgress,
    completed,
    percent,
    byTier,
    breakdown: {
      algorithm: 'Development Progress',
      version: ALGORITHM_VERSIONS.development,
      summary: `${completed} of ${total} development activities demonstrated completion (${percent}%).`,
      steps: [
        { label: 'Completed', detail: 'Counts toward plan progress only when evidence and a check or post-assessment are accepted.' },
        { label: 'In progress', detail: 'Work started but improvement not yet demonstrated.' },
        { label: 'Tiers', detail: 'Foundation → Core → Advanced sequencing is reported separately.' },
      ],
      assumptions: [
        'Clicking "mark complete" alone does not credit a competency level.',
        'A knowledge check needs 70% or higher, plus practical evidence, to credit one level.',
        'A linked post-assessment can credit the demonstrated higher level directly.',
      ],
    },
  };
}
