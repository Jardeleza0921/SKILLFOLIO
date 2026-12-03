import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dataAdapter } from '../services';
import { useAuth } from './AuthContext';
import type {
  Achievement,
  AssessmentAttempt,
  AssessmentResult,
  CareerMatch,
  CareerPreference,
  CareerRequirement,
  CareerRole,
  CareerValidationResult,
  Certification,
  CompetencyDomain,
  CompetencyEvidence,
  CompetencySkill,
  DevelopmentActivity,
  DevelopmentPlan,
  DevelopmentProgress,
  Grade,
  GradingScale,
  PortfolioSettings,
  PostAssessmentResult,
  Project,
  Semester,
  SkillGap,
  StudentCompetency,
  StudentProfile,
  Subject,
  SupportRequest,
  SupportResponse,
  AcademicYear,
  ValidationWeights,
} from '../types';
import { computeAcademicPerformance, type AcademicResult } from '../algorithms/academic';
import { computePortfolioCompletion, type PortfolioCompletionResult } from '../algorithms/portfolio';
import { computeDevelopmentProgress } from '../algorithms/development';
import { DEFAULT_VALIDATION_WEIGHTS } from '../shared/constants';

export interface StudentWorkspaceData {
  profile: StudentProfile | null;
  grades: Grade[];
  subjects: Subject[];
  semesters: Semester[];
  years: AcademicYear[];
  scale: GradingScale | null;
  projects: Project[];
  certifications: Certification[];
  achievements: Achievement[];
  attempts: AssessmentAttempt[];
  results: AssessmentResult[];
  competencies: StudentCompetency[];
  domains: CompetencyDomain[];
  skills: CompetencySkill[];
  careers: CareerRole[];
  requirements: CareerRequirement[];
  preferences: CareerPreference[];
  matches: CareerMatch[];
  validations: CareerValidationResult[];
  gaps: SkillGap[];
  plans: DevelopmentPlan[];
  activities: DevelopmentActivity[];
  progress: DevelopmentProgress[];
  postAssessments: PostAssessmentResult[];
  evidence: CompetencyEvidence[];
  requests: SupportRequest[];
  responses: SupportResponse[];
  settings: PortfolioSettings | null;
  weights: ValidationWeights;
}

interface WorkspaceContextValue {
  data: StudentWorkspaceData | null;
  loading: boolean;
  error: string | null;
  academic: AcademicResult;
  portfolio: PortfolioCompletionResult;
  development: ReturnType<typeof computeDevelopmentProgress>;
  preferredCareer: CareerRole | null;
  latestValidation: CareerValidationResult | null;
  latestResult: AssessmentResult | null;
  matches: { career: CareerRole; score: number; classification: string }[];
  activePlan: DevelopmentPlan | null;
  planActivities: DevelopmentActivity[];
  refresh: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const emptyAcademic = computeAcademicPerformance([], null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [data, setData] = useState<StudentWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user || user.role !== 'student') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [
        profiles,
        grades,
        subjects,
        semesters,
        years,
        scales,
        projects,
        certifications,
        achievements,
        attempts,
        results,
        competencies,
        domains,
        skills,
        careers,
        requirements,
        preferences,
        matches,
        validations,
        gaps,
        plans,
        activities,
        progress,
        postAssessments,
        evidence,
        requests,
        responses,
        settingsRows,
        settingsValues,
      ] = await Promise.all([
        dataAdapter.list('studentProfiles', { where: { userId: user.id } }),
        dataAdapter.list('grades', { where: { studentId: user.studentId } }),
        dataAdapter.list('subjects'),
        dataAdapter.list('semesters'),
        dataAdapter.list('academicYears'),
        dataAdapter.list('gradingScales'),
        dataAdapter.list('projects', { where: { studentId: user.studentId } }),
        dataAdapter.list('certifications', { where: { studentId: user.studentId } }),
        dataAdapter.list('achievements', { where: { studentId: user.studentId } }),
        dataAdapter.list('assessmentAttempts', { where: { studentId: user.studentId } }),
        dataAdapter.list('assessmentResults', { where: { studentId: user.studentId } }),
        dataAdapter.list('studentCompetencies', { where: { studentId: user.studentId } }),
        dataAdapter.list('competencyDomains'),
        dataAdapter.list('competencySkills'),
        dataAdapter.list('careerRoles'),
        dataAdapter.list('careerRequirements'),
        dataAdapter.list('careerPreferences', { where: { studentId: user.studentId } }),
        dataAdapter.list('careerMatches', { where: { studentId: user.studentId } }),
        dataAdapter.list('careerValidationResults', { where: { studentId: user.studentId } }),
        dataAdapter.list('skillGaps', { where: { studentId: user.studentId } }),
        dataAdapter.list('developmentPlans', { where: { studentId: user.studentId } }),
        dataAdapter.list('developmentActivities', { where: { studentId: user.studentId } }),
        dataAdapter.list('developmentProgress', { where: { studentId: user.studentId } }),
        dataAdapter.list('postAssessmentResults', { where: { studentId: user.studentId } }),
        dataAdapter.list('competencyEvidence', { where: { studentId: user.studentId } }),
        dataAdapter.list('supportRequests', { where: { studentId: user.studentId } }),
        dataAdapter.list('supportResponses'),
        dataAdapter.list('portfolioSettings', { where: { studentId: user.studentId } }),
        dataAdapter.list('systemSettings'),
      ]);

      const weightSetting = settingsValues.find((entry) => entry.key === 'validation.weights');

      setData({
        profile: profiles[0] ?? null,
        grades,
        subjects,
        semesters,
        years,
        scale: scales.find((entry) => entry.isActive) ?? null,
        projects,
        certifications,
        achievements,
        attempts,
        results,
        competencies,
        domains,
        skills,
        careers,
        requirements,
        preferences,
        matches,
        validations,
        gaps,
        plans,
        activities,
        progress,
        postAssessments,
        evidence,
        requests,
        responses,
        settings: settingsRows[0] ?? null,
        weights: { ...DEFAULT_VALIDATION_WEIGHTS, ...((weightSetting?.value as Partial<ValidationWeights>) ?? {}) },
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load your SkillFolio records.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const value = useMemo<WorkspaceContextValue>(() => {
    const empty: StudentWorkspaceData = {
      profile: null,
      grades: [],
      subjects: [],
      semesters: [],
      years: [],
      scale: null,
      projects: [],
      certifications: [],
      achievements: [],
      attempts: [],
      results: [],
      competencies: [],
      domains: [],
      skills: [],
      careers: [],
      requirements: [],
      preferences: [],
      matches: [],
      validations: [],
      gaps: [],
      plans: [],
      activities: [],
      progress: [],
      postAssessments: [],
      evidence: [],
      requests: [],
      responses: [],
      settings: null,
      weights: DEFAULT_VALIDATION_WEIGHTS,
    };
    const source = data ?? empty;

    const academic =
      source.grades.length > 0 || source.subjects.length > 0
        ? computeAcademicPerformance(
            source.grades.map((entry) => {
              const subject = source.subjects.find((item) => item.id === entry.subjectId);
              const semester = source.semesters.find((item) => item.id === entry.semesterId);
              const year = source.years.find((item) => item.id === entry.academicYearId);
              return {
                gradeId: entry.id,
                gradeValue: entry.gradeValue,
                status: entry.status,
                units: subject?.units ?? 0,
                semesterId: entry.semesterId,
                semesterLabel: semester?.label ?? 'Semester',
                academicYearName: year?.name ?? 'Academic Year',
                subjectCode: subject?.code ?? 'Subject',
                subjectTitle: subject?.title ?? 'Subject',
              };
            }),
            source.scale
              ? {
                  passingGrade: source.scale.passingGrade,
                  includeUnverified: source.scale.includeUnverified,
                  includeIncomplete: source.scale.includeIncomplete,
                  weightedByUnits: true,
                  bands: source.scale.bands,
                }
              : null,
          )
        : emptyAcademic;

    const preference = source.preferences.find((entry) => entry.isCurrent) ?? null;
    const preferredCareer = preference
      ? source.careers.find((career) => career.id === preference.careerId) ?? null
      : null;

    const latestValidation =
      [...source.validations]
        .filter((entry) => !preferredCareer || entry.careerId === preferredCareer.id)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] ?? null;

    const portfolio = computePortfolioCompletion({
      profile: source.profile,
      competencies: source.competencies,
      projects: source.projects,
      certifications: source.certifications,
      preference,
      career: preferredCareer,
      settings: source.settings,
    });

    const development = computeDevelopmentProgress(source.activities);
    const activePlan = [...source.plans].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).find((plan) => plan.status === 'active') ?? null;
    const planActivities = source.activities
      .filter((activity) => !activePlan || activity.planId === activePlan.id)
      .sort((a, b) => a.order - b.order);

    const latestByCareer = new Map<string, CareerMatch>();
    for (const match of [...source.matches].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))) {
      latestByCareer.set(match.careerId, match);
    }
    const matches = [...latestByCareer.entries()]
      .map(([careerId, match]) => ({
        career: source.careers.find((career) => career.id === careerId),
        score: match.score,
        classification: match.classification,
      }))
      .filter((entry): entry is { career: CareerRole; score: number; classification: string } => Boolean(entry.career))
      .sort((a, b) => b.score - a.score);

    return {
      data: data,
      loading,
      error,
      academic,
      portfolio,
      development,
      preferredCareer,
      latestValidation,
      latestResult: [...source.results].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] ?? null,
      matches,
      activePlan,
      planActivities,
      refresh: load,
    };
  }, [data, loading, error, load]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return context;
}
