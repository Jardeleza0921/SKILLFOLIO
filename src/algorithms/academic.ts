import type { AlgorithmBreakdown, GradeStatus, GradeBand } from '../types';
import { ALGORITHM_VERSIONS } from '../shared/constants';
import { round } from '../lib/utils';

/**
 * Academic Performance Algorithm — v1.0.0
 *
 * Computes unit-weighted semester and cumulative averages from grade records
 * using an institution-configured policy. Grades must be numeric and inside the
 * policy range; invalid, incomplete or (by default) unverified records are
 * excluded and reported with a reason so the result is reproducible.
 */

export interface AcademicPolicy {
  passingGrade: number;
  minGrade: number;
  maxGrade: number;
  includeUnverified: boolean;
  includeIncomplete: boolean;
  weightedByUnits: boolean;
  bands: GradeBand[];
}

export const DEFAULT_POLICY: AcademicPolicy = {
  passingGrade: 75,
  minGrade: 0,
  maxGrade: 100,
  includeUnverified: false,
  includeIncomplete: false,
  weightedByUnits: true,
  bands: [],
};

export interface AcademicGradeInput {
  gradeId: string;
  gradeValue: number | null;
  status: GradeStatus;
  units: number;
  semesterId: string;
  semesterLabel: string;
  academicYearName: string;
  subjectCode: string;
  subjectTitle: string;
}

export interface ExcludedGrade {
  gradeId: string;
  subjectCode: string;
  reason: string;
}

export interface SemesterSummary {
  semesterId: string;
  label: string;
  academicYear: string;
  average: number | null;
  unitsIncluded: number;
  subjectsIncluded: number;
  subjectsExcluded: number;
  standing: string;
  trendDelta?: number | null;
}

export interface AcademicResult {
  semesterSummaries: SemesterSummary[];
  cumulativeAverage: number | null;
  unitsEarned: number;
  unitsIncluded: number;
  standing: string;
  trend: { semesterId: string; label: string; average: number | null }[];
  trendDirection: 'up' | 'down' | 'flat' | 'insufficient';
  included: { gradeId: string; subjectCode: string; units: number; gradeValue: number }[];
  excluded: ExcludedGrade[];
  breakdown: AlgorithmBreakdown;
  algorithmVersion: string;
}

export function normalizePolicy(partial?: Partial<AcademicPolicy> | null): AcademicPolicy {
  return {
    ...DEFAULT_POLICY,
    ...(partial ?? {}),
    bands: partial?.bands?.length ? partial.bands : DEFAULT_POLICY.bands,
  };
}

export function validateGradeValue(value: number | null, policy: AcademicPolicy): { valid: boolean; reason?: string } {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return { valid: false, reason: 'No grade value recorded (incomplete or pending).' };
  }
  if (!Number.isFinite(value)) return { valid: false, reason: 'Grade is not a finite number.' };
  if (value < policy.minGrade || value > policy.maxGrade) {
    return { valid: false, reason: `Grade ${value} is outside the configured range ${policy.minGrade}–${policy.maxGrade}.` };
  }
  return { valid: true };
}

export function classifyStanding(average: number | null, policy: AcademicPolicy): string {
  if (average === null) return 'Insufficient verified records';
  if (average < policy.passingGrade) return 'Needs academic support';
  const bands = [...policy.bands].sort((a, b) => b.min - a.min);
  const band = bands.find((entry) => average >= entry.min && average <= entry.max) ?? bands[0];
  return band ? `${band.label} standing` : 'Satisfactory standing';
}

function weightedAverage(records: { gradeValue: number; units: number }[], weighted: boolean): number | null {
  if (records.length === 0) return null;
  if (!weighted) {
    return round(records.reduce((total, record) => total + record.gradeValue, 0) / records.length, 2);
  }
  const units = records.reduce((total, record) => total + record.units, 0);
  if (units <= 0) return null;
  return round(records.reduce((total, record) => total + record.gradeValue * record.units, 0) / units, 2);
}

export function computeAcademicPerformance(
  grades: AcademicGradeInput[],
  policyInput?: Partial<AcademicPolicy> | null,
): AcademicResult {
  const policy = normalizePolicy(policyInput);
  const included: AcademicResult['included'] = [];
  const excluded: ExcludedGrade[] = [];

  for (const grade of grades) {
    const validation = validateGradeValue(grade.gradeValue, policy);
    if (!validation.valid) {
      if (!(policy.includeIncomplete && grade.gradeValue === null && grade.status !== 'rejected')) {
        excluded.push({ gradeId: grade.gradeId, subjectCode: grade.subjectCode, reason: validation.reason ?? 'Invalid record.' });
        continue;
      }
    }
    if (grade.status === 'rejected') {
      excluded.push({ gradeId: grade.gradeId, subjectCode: grade.subjectCode, reason: 'Record rejected during verification.' });
      continue;
    }
    if (grade.status === 'pending' && !policy.includeUnverified) {
      excluded.push({
        gradeId: grade.gradeId,
        subjectCode: grade.subjectCode,
        reason: 'Unverified grade excluded by the institutional policy.',
      });
      continue;
    }
    if (!(grade.units > 0)) {
      excluded.push({ gradeId: grade.gradeId, subjectCode: grade.subjectCode, reason: 'Subject has no valid unit credit.' });
      continue;
    }
    included.push({
      gradeId: grade.gradeId,
      subjectCode: grade.subjectCode,
      units: grade.units,
      gradeValue: grade.gradeValue as number,
    });
  }

  const bySemester = new Map<string, AcademicGradeInput[]>();
  for (const grade of grades) {
    const key = grade.semesterId;
    const list = bySemester.get(key) ?? [];
    list.push(grade);
    bySemester.set(key, list);
  }

  const semesterSummaries: SemesterSummary[] = [...bySemester.entries()]
    .map(([semesterId, semesterGrades]) => {
      const kept = semesterGrades.filter((grade) => included.some((row) => row.gradeId === grade.gradeId));
      const average = weightedAverage(
        kept.map((grade) => ({ gradeValue: grade.gradeValue as number, units: grade.units })),
        policy.weightedByUnits,
      );
      const sample = semesterGrades[0];
      return {
        semesterId,
        label: sample.semesterLabel,
        academicYear: sample.academicYearName,
        average,
        unitsIncluded: kept.reduce((total, grade) => total + grade.units, 0),
        subjectsIncluded: kept.length,
        subjectsExcluded: semesterGrades.length - kept.length,
        standing: classifyStanding(average, policy),
      };
    })
    .sort((left, right) => {
      const labelCompare = left.academicYear.localeCompare(right.academicYear);
      return labelCompare !== 0 ? labelCompare : left.label.localeCompare(right.label);
    });

  semesterSummaries.forEach((semester, index) => {
    if (index === 0) {
      semester.trendDelta = null;
      return;
    }
    const previous = semesterSummaries[index - 1].average;
    semester.trendDelta =
      previous === null || semester.average === null ? null : round(semester.average - previous, 2);
  });

  const cumulativeAverage = weightedAverage(
    included.map((row) => ({ gradeValue: row.gradeValue, units: row.units })),
    policy.weightedByUnits,
  );

  const withAverages = semesterSummaries.filter((semester) => semester.average !== null);
  const lastTwo = withAverages.slice(-2);
  let trendDirection: AcademicResult['trendDirection'] = 'insufficient';
  if (withAverages.length >= 2) {
    const delta = (lastTwo[1].average as number) - (lastTwo[0].average as number);
    trendDirection = delta > 0.5 ? 'up' : delta < -0.5 ? 'down' : 'flat';
  }

  const unitsEarned = included
    .filter((record) => record.gradeValue >= policy.passingGrade)
    .reduce((total, record) => total + record.units, 0);

  const breakdown: AlgorithmBreakdown = {
    algorithm: 'Academic Performance',
    version: ALGORITHM_VERSIONS.academic,
    summary:
      cumulativeAverage === null
        ? 'No records met the institutional calculation policy.'
        : `Cumulative average ${cumulativeAverage} across ${included.length} included record(s).`,
    steps: [
      {
        label: 'Policy',
        detail: `Passing grade ${policy.passingGrade}; unit-weighted ${policy.weightedByUnits ? 'enabled' : 'disabled'}; unverified ${policy.includeUnverified ? 'included' : 'excluded'}.`,
      },
      { label: 'Records considered', detail: `${grades.length} grade record(s) reviewed.`, value: grades.length },
      { label: 'Records included', detail: `${included.length} record(s) included.`, value: included.length },
      { label: 'Records excluded', detail: `${excluded.length} record(s) excluded with documented reasons.`, value: excluded.length },
      {
        label: 'Formula',
        detail: policy.weightedByUnits
          ? 'Σ(grade × units) ÷ Σ(units) over included records.'
          : 'Arithmetic mean over included records.',
      },
    ],
    assumptions: [
      'Only numeric grades inside the configured scale are used.',
      'Pending records are excluded unless the policy explicitly includes unverified grades.',
      'Incomplete subjects are not counted as failures; they are excluded and reported.',
    ],
  };

  return {
    semesterSummaries,
    cumulativeAverage,
    unitsEarned,
    unitsIncluded: included.reduce((total, record) => total + record.units, 0),
    standing: classifyStanding(cumulativeAverage, policy),
    trend: semesterSummaries.map((semester) => ({
      semesterId: semester.semesterId,
      label: `${semester.academicYear} · ${semester.label}`,
      average: semester.average,
    })),
    trendDirection,
    included,
    excluded,
    breakdown,
    algorithmVersion: ALGORITHM_VERSIONS.academic,
  };
}
