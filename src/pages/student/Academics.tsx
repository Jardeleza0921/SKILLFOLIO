import { useMemo, useState } from 'react';
import { BookOpen, Calculator, CircleAlert, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  StatCard,
} from '../../components/ui';
import { TrendLine } from '../../components/charts';
import { formatDate } from '../../lib/utils';
import type { Grade } from '../../types';

export default function StudentAcademics() {
  const { data, loading, academic, refresh } = useWorkspace();
  const { push } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [removing, setRemoving] = useState<Grade | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ yearId: '', semesterId: '', subjectId: '', gradeValue: '', notes: '' });
  const [filterYear, setFilterYear] = useState('all');
  const [filterSemester, setFilterSemester] = useState('all');

  const rows = useMemo(() => {
    if (!data) return [];
    return data.grades
      .map((grade) => ({
        grade,
        subject: data.subjects.find((subject) => subject.id === grade.subjectId),
        semester: data.semesters.find((semester) => semester.id === grade.semesterId),
        year: data.years.find((year) => year.id === grade.academicYearId),
      }))
      .filter((row) => (filterYear === 'all' ? true : row.grade.academicYearId === filterYear))
      .filter((row) => (filterSemester === 'all' ? true : row.grade.semesterId === filterSemester))
      .sort((a, b) => {
        const left = `${a.year?.name ?? ''} ${a.semester?.term ?? 0}`;
        const right = `${b.year?.name ?? ''} ${b.semester?.term ?? 0}`;
        return left.localeCompare(right);
      });
  }, [data, filterYear, filterSemester]);

  if (loading || !data) return <Spinner label="Loading academic records" />;

  const pending = data.grades.filter((grade) => grade.status === 'pending');
  const rejected = data.grades.filter((grade) => grade.status === 'rejected');
  const semestersForYear = data.semesters.filter((semester) => semester.academicYearId === form.yearId);
  const policy = data.scale;

  const openAdd = () => {
    const currentYear = data.years.find((year) => year.isCurrent) ?? data.years[0];
    const currentSemester = data.semesters.find((semester) => semester.academicYearId === currentYear?.id) ?? data.semesters[0];
    setForm({
      yearId: currentYear?.id ?? '',
      semesterId: currentSemester?.id ?? '',
      subjectId: data.subjects[0]?.id ?? '',
      gradeValue: '',
      notes: '',
    });
    setError(null);
    setAddOpen(true);
  };

  const submitGrade = async () => {
    setError(null);
    const value = Number(form.gradeValue);
    if (!form.yearId || !form.semesterId || !form.subjectId) {
      setError('Select the academic year, semester and subject.');
      return;
    }
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      setError('Enter a grade between 0 and 100. Your institution’s scale is configurable; values outside it are rejected.');
      return;
    }
    setBusy(true);
    try {
      await dataAdapter.create('grades', {
        studentId: data.profile?.id,
        subjectId: form.subjectId,
        academicYearId: form.yearId,
        semesterId: form.semesterId,
        gradeValue: value,
        status: 'pending',
        enteredBy: 'self',
        notes: form.notes.trim() || 'Submitted by student; awaiting verification.',
        createdAt: new Date().toISOString(),
      });
      await refresh();
      push('Grade submitted. It stays unverified until the registrar confirms it.', 'success');
      setAddOpen(false);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  };

  const deleteGrade = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await dataAdapter.remove('grades', removing.id);
      await refresh();
      push('Pending grade removed.', 'success');
      setRemoving(null);
    } catch (deleteError) {
      push(errorMessage(deleteError), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academic records"
        title="Your academic performance"
        description="Semester and cumulative averages follow your institution’s configured grading policy. Pending records are shown separately and excluded from official averages by default."
        actions={<Button icon={Plus} onClick={openAdd}>Submit a grade</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Cumulative average" value={academic.cumulativeAverage === null ? '—' : academic.cumulativeAverage.toFixed(2)} hint={academic.standing} icon={Calculator} tone="brand" />
        <StatCard label="Units included" value={academic.unitsIncluded} hint={`${academic.unitsEarned} unit(s) passed`} icon={BookOpen} tone="teal" />
        <StatCard label="Verified records" value={data.grades.filter((grade) => grade.status === 'verified').length} hint={`${data.grades.length} total records`} icon={ShieldCheck} tone="navy" />
        <StatCard label="Awaiting verification" value={pending.length} hint={rejected.length ? `${rejected.length} rejected record(s)` : 'Excluded from averages'} icon={CircleAlert} tone="amber" />
      </div>

      {rejected.length > 0 ? (
        <Alert tone="warning" title="Some records were rejected">
          {rejected.length} submitted record(s) were rejected during verification and are excluded from all averages. Review the
          notes in the table and contact the registrar if you believe a correction is needed.
        </Alert>
      ) : null}

      <Card>
        <CardHeader
          title="Performance trend"
          description={
            policy
              ? `Policy: passing ${policy.passingGrade}, unverified grades ${policy.includeUnverified ? 'included' : 'excluded'}, incomplete ${policy.includeIncomplete ? 'included' : 'excluded'}.`
              : 'No grading policy is configured yet.'
          }
        />
        <div className="px-3 pb-4 pt-2">
          <TrendLine data={academic.trend.map((entry) => ({ label: entry.label, value: entry.average }))} />
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Grade records"
          description="Only verified records contribute to the cumulative average under the default policy."
          action={
            <div className="flex flex-wrap gap-2">
              <Select value={filterYear} onChange={(event) => setFilterYear(event.target.value)} className="h-9 w-auto text-xs">
                <option value="all">All years</option>
                {data.years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
              </Select>
              <Select value={filterSemester} onChange={(event) => setFilterSemester(event.target.value)} className="h-9 w-auto text-xs">
                <option value="all">All semesters</option>
                {data.semesters.map((semester) => <option key={semester.id} value={semester.id}>{semester.label}</option>)}
              </Select>
            </div>
          }
        />
        <div className="overflow-x-auto">
          {rows.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={BookOpen} title="No grade records in this view" description="Submit a grade or adjust the filters." action={<Button size="sm" icon={Plus} onClick={openAdd}>Submit a grade</Button>} />
            </div>
          ) : (
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-4 py-3 font-semibold">Academic period</th>
                  <th className="px-4 py-3 font-semibold">Units</th>
                  <th className="px-4 py-3 font-semibold">Grade</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Recorded</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map(({ grade, subject, semester, year }) => {
                  const band = policy?.bands.find((entry) => grade.gradeValue !== null && grade.gradeValue >= entry.min && grade.gradeValue <= entry.max);
                  return (
                    <tr key={grade.id} className="hover:bg-canvas-soft/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{subject?.code ?? 'Unknown subject'}</p>
                        <p className="text-xs text-ink-subtle">{subject?.title ?? '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {year?.name ?? '—'}
                        <span className="block text-ink-subtle">{semester?.label ?? '—'}</span>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{subject?.units ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-ink">{grade.gradeValue ?? '—'}</span>
                        {band ? <span className="block text-[11px] text-ink-subtle">{band.label}</span> : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={grade.status === 'verified' ? 'success' : grade.status === 'pending' ? 'warning' : 'danger'}>
                          {grade.status}
                        </Badge>
                        {grade.notes ? <p className="mt-1 max-w-[16rem] text-[11px] leading-snug text-ink-subtle">{grade.notes}</p> : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {formatDate(grade.createdAt)}
                        {grade.verifiedAt ? <span className="block text-[11px] text-teal-600">Verified {formatDate(grade.verifiedAt)}</span> : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {grade.status === 'pending' ? (
                          <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setRemoving(grade)} aria-label="Remove pending grade" />
                        ) : (
                          <span className="text-[11px] text-ink-subtle">Locked</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="How averages are calculated" />
          <div className="space-y-3 p-5 text-sm leading-relaxed text-ink-muted">
            <p>
              <strong>Semester average</strong> = Σ(grade × subject units) ÷ Σ(subject units), using included records only.
            </p>
            <p>
              <strong>Cumulative average</strong> = Σ(grade × units) ÷ Σ(units) across every included record from every semester.
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-xs text-ink-muted">
              <li>Pending grades are excluded unless the institution enables unverified grades in its policy.</li>
              <li>Incomplete subjects are excluded, never counted as failures.</li>
              <li>Invalid values outside the configured scale are rejected at entry.</li>
              <li>Rejected records remain visible to you but never affect the average.</li>
            </ul>
            <p className="rounded-lg bg-canvas-soft px-3 py-2 text-xs text-ink-muted">
              Academic support indicators appear in career validation, but they never determine suitability on their own.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Semester summaries" description={`${academic.excluded.length} record(s) excluded with reasons.`} />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Period</th>
                  <th className="px-4 py-2.5 font-semibold">Average</th>
                  <th className="px-4 py-2.5 font-semibold">Included</th>
                  <th className="px-4 py-2.5 font-semibold">Standing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {academic.semesterSummaries.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-xs text-ink-subtle">No semesters recorded yet.</td></tr>
                ) : (
                  academic.semesterSummaries.map((semester) => (
                    <tr key={semester.semesterId}>
                      <td className="px-4 py-2.5 text-xs text-ink-soft">{semester.academicYear}<span className="block text-ink-subtle">{semester.label}</span></td>
                      <td className="px-4 py-2.5 font-semibold text-ink">{semester.average ?? '—'}</td>
                      <td className="px-4 py-2.5 text-xs text-ink-muted">{semester.subjectsIncluded}/{semester.subjectsIncluded + semester.subjectsExcluded}</td>
                      <td className="px-4 py-2.5 text-xs text-ink-muted">{semester.standing}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {academic.excluded.length > 0 ? (
            <div className="border-t border-line p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Excluded records</p>
              <ul className="mt-2 space-y-1 text-xs text-ink-muted">
                {academic.excluded.slice(0, 5).map((record) => (
                  <li key={record.gradeId}>{record.subjectCode}: {record.reason}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Submit a grade record"
        description="Student-submitted records are marked pending until an administrator verifies them."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)} disabled={busy}>Cancel</Button>
            <Button loading={busy} onClick={() => void submitGrade()}>Submit for verification</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Academic year" required>
              <Select
                value={form.yearId}
                onChange={(event) => {
                  const yearId = event.target.value;
                  const semester = data.semesters.find((entry) => entry.academicYearId === yearId);
                  setForm((current) => ({ ...current, yearId, semesterId: semester?.id ?? '' }));
                }}
              >
                {data.years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
              </Select>
            </Field>
            <Field label="Semester" required>
              <Select value={form.semesterId} onChange={(event) => setForm((current) => ({ ...current, semesterId: event.target.value }))}>
                {semestersForYear.map((semester) => <option key={semester.id} value={semester.id}>{semester.label}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Subject" required>
            <Select value={form.subjectId} onChange={(event) => setForm((current) => ({ ...current, subjectId: event.target.value }))}>
              {data.subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} — {subject.title} ({subject.units} units)</option>)}
            </Select>
          </Field>
          <Field label="Final grade" required hint={`scale ${policy?.name ?? 'institutional'}, passing ${policy?.passingGrade ?? 75}`}>
            <Input type="number" min={0} max={100} step="0.01" value={form.gradeValue} onChange={(event) => setForm((current) => ({ ...current, gradeValue: event.target.value }))} />
          </Field>
          <Field label="Notes" hint="optional context for the verifier">
            <Input value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} placeholder="e.g. grade for the first semester, transferred from another campus" />
          </Field>
          <Alert tone="info">
            Subject lists and grading scales are maintained by the institution. If a subject is missing, request it through support
            instead of recording it under another subject.
          </Alert>
        </div>
      </Modal>

      <Modal
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove this pending grade?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)} disabled={busy}>Cancel</Button>
            <Button variant="danger" loading={busy} onClick={() => void deleteGrade()}>Remove record</Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          This removes the pending record for {removing?.gradeValue ?? '—'}. Verified records cannot be removed here.
        </p>
      </Modal>
    </div>
  );
}
