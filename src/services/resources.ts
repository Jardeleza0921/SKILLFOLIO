import type { DataSnapshot, SessionRecord } from '../types';

/** Every persisted collection in SkillFolio. Shared by both storage adapters and the server registry. */
export interface ResourceTypes extends DataSnapshot {
  sessions: SessionRecord[];
}

export type ResourceName = keyof ResourceTypes;

/** Row type of a resource collection (ResourceTypes values are arrays). */
export type ResourceItem<K extends ResourceName> = ResourceTypes[K][number];

export const RESOURCE_NAMES: ResourceName[] = [
  'users',
  'studentProfiles',
  'sessions',
  'academicYears',
  'semesters',
  'subjects',
  'grades',
  'gradingScales',
  'questionnaires',
  'questionnaireVersions',
  'questions',
  'answerOptions',
  'assessmentAttempts',
  'assessmentResponses',
  'assessmentResults',
  'competencyDomains',
  'competencySkills',
  'studentCompetencies',
  'competencyEvidence',
  'projects',
  'certifications',
  'achievements',
  'careerRoles',
  'careerRequirements',
  'careerPreferences',
  'careerMatches',
  'careerValidationResults',
  'skillGaps',
  'developmentPlans',
  'developmentActivities',
  'developmentProgress',
  'postAssessmentResults',
  'supportRequests',
  'supportResponses',
  'activityLogs',
  'systemSettings',
  'portfolioSettings',
];

/** Resources a student may never read or write for other students, or at all. */
export const ADMIN_ONLY_RESOURCES: ResourceName[] = ['users', 'sessions', 'activityLogs', 'systemSettings'];

export type SkillFolioDatabase = { [K in ResourceName]: ResourceTypes[K] };

export function emptyDatabase(): SkillFolioDatabase {
  return RESOURCE_NAMES.reduce((database, name) => {
    (database as Record<string, unknown[]>)[name] = [];
    return database;
  }, {} as SkillFolioDatabase);
}

export function isResourceName(value: string): value is ResourceName {
  return (RESOURCE_NAMES as string[]).includes(value);
}
