import { useCallback, useEffect, useState } from 'react';
import { dataAdapter } from '../services';
import type {
  AcademicYear,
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
  CompetencySkill,
  DevelopmentActivity,
  DevelopmentPlan,
  DevelopmentProgress,
  Grade,
  GradingScale,
  PortfolioSettings,
  Project,
  Questionnaire,
  QuestionnaireVersion,
  Semester,
  SkillGap,
  StudentCompetency,
  StudentProfile,
  Subject,
  SupportRequest,
  SupportResponse,
  SystemSetting,
  User,
} from '../types';
import type { Question } from '../types';
import { computeAcademicPerformance, type AcademicResult } from '../algorithms/academic';
import { computePortfolioCompletion } from '../algorithms/portfolio';

export interface AdminData {
  users: User[];
  profiles: StudentProfile[];
  grades: Grade[];
  subjects: Subject[];
  years: AcademicYear[];
  semesters: Semester[];
  scales: GradingScale[];
  questionnaires: Questionnaire[];
  versions: QuestionnaireVersion[];
  questions: Question[];
  domains: CompetencyDomain[];
  skills: CompetencySkill[];
  careers: CareerRole[];
  requirements: CareerRequirement[];
  certifications: Certification[];
  projects: Project[];
  achievements: Achievement[];
  attempts: AssessmentAttempt[];
  results: AssessmentResult[];
  competencies: StudentCompetency[];
  plans: DevelopmentPlan[];
  activities: DevelopmentActivity[];
  progress: DevelopmentProgress[];
  preferences: CareerPreference[];
  matches: CareerMatch[];
  validations: CareerValidationResult[];
  gaps: SkillGap[];
  requests: SupportRequest[];
  responses: SupportResponse[];
  portfolio: PortfolioSettings[];
  logs: import('../types').ActivityLog[];
  settings: SystemSetting[];
}

export function useAdminData() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        users,
        profiles,
        grades,
        subjects,
        years,
        semesters,
        scales,
        questionnaires,
        versions,
        questions,
        domains,
        skills,
        careers,
        requirements,
        certifications,
        projects,
        achievements,
        attempts,
        results,
        competencies,
        plans,
        activities,
        progress,
        preferences,
        matches,
        validations,
        gaps,
        requests,
        responses,
        portfolio,
        logs,
        settings,
      ] = await Promise.all([
        dataAdapter.list('users'),
        dataAdapter.list('studentProfiles'),
        dataAdapter.list('grades'),
        dataAdapter.list('subjects'),
        dataAdapter.list('academicYears'),
        dataAdapter.list('semesters'),
        dataAdapter.list('gradingScales'),
        dataAdapter.list('questionnaires'),
        dataAdapter.list('questionnaireVersions'),
        dataAdapter.list('questions'),
        dataAdapter.list('competencyDomains'),
        dataAdapter.list('competencySkills'),
        dataAdapter.list('careerRoles'),
        dataAdapter.list('careerRequirements'),
        dataAdapter.list('certifications'),
        dataAdapter.list('projects'),
        dataAdapter.list('achievements'),
        dataAdapter.list('assessmentAttempts'),
        dataAdapter.list('assessmentResults'),
        dataAdapter.list('studentCompetencies'),
        dataAdapter.list('developmentPlans'),
        dataAdapter.list('developmentActivities'),
        dataAdapter.list('developmentProgress'),
        dataAdapter.list('careerPreferences'),
        dataAdapter.list('careerMatches'),
        dataAdapter.list('careerValidationResults'),
        dataAdapter.list('skillGaps'),
        dataAdapter.list('supportRequests'),
        dataAdapter.list('supportResponses'),
        dataAdapter.list('portfolioSettings'),
        dataAdapter.list('activityLogs'),
        dataAdapter.list('systemSettings'),
      ]);
      setData({
        users,
        profiles,
        grades,
        subjects,
        years,
        semesters,
        scales,
        questionnaires,
        versions,
        questions,
        domains,
        skills,
        careers,
        requirements,
        certifications,
        projects,
        achievements,
        attempts,
        results,
        competencies,
        plans,
        activities,
        progress,
        preferences,
        matches,
        validations,
        gaps,
        requests,
        responses,
        portfolio,
        logs,
        settings,
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load administrator data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}

export function studentUsers(data: AdminData): User[] {
  return data.users.filter((user) => user.role === 'student');
}

export function profileFor(data: AdminData, userId: string): StudentProfile | undefined {
  return data.profiles.find((profile) => profile.userId === userId);
}

export function academicFor(data: AdminData, studentId: string): AcademicResult {
  const scale = data.scales.find((entry) => entry.isActive);
  return computeAcademicPerformance(
    data.grades
      .filter((grade) => grade.studentId === studentId)
      .map((grade) => {
        const subject = data.subjects.find((item) => item.id === grade.subjectId);
        const semester = data.semesters.find((item) => item.id === grade.semesterId);
        const year = data.years.find((item) => item.id === grade.academicYearId);
        return {
          gradeId: grade.id,
          gradeValue: grade.gradeValue,
          status: grade.status,
          units: subject?.units ?? 0,
          semesterId: grade.semesterId,
          semesterLabel: semester?.label ?? 'Semester',
          academicYearName: year?.name ?? 'Academic Year',
          subjectCode: subject?.code ?? 'Subject',
          subjectTitle: subject?.title ?? 'Subject',
        };
      }),
    scale
      ? {
          passingGrade: scale.passingGrade,
          includeUnverified: scale.includeUnverified,
          includeIncomplete: scale.includeIncomplete,
          weightedByUnits: true,
          bands: scale.bands,
        }
      : null,
  );
}

export function preferredCareerFor(data: AdminData, studentId: string): CareerRole | null {
  const preference = data.preferences.find((entry) => entry.studentId === studentId && entry.isCurrent);
  return preference ? data.careers.find((career) => career.id === preference.careerId) ?? null : null;
}

export function portfolioFor(data: AdminData, profile: StudentProfile) {
  const preference = data.preferences.find((entry) => entry.studentId === profile.id && entry.isCurrent) ?? null;
  const career = preference ? data.careers.find((entry) => entry.id === preference.careerId) ?? null : null;
  return computePortfolioCompletion({
    profile,
    competencies: data.competencies.filter((entry) => entry.studentId === profile.id),
    projects: data.projects.filter((entry) => entry.studentId === profile.id),
    certifications: data.certifications.filter((entry) => entry.studentId === profile.id),
    preference,
    career,
    settings: data.portfolio.find((entry) => entry.studentId === profile.id) ?? null,
  });
}

export function latestValidationFor(data: AdminData, studentId: string) {
  return [...data.validations]
    .filter((entry) => entry.studentId === studentId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] ?? null;
}
