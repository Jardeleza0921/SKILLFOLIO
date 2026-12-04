import { useState } from 'react';
import { BookOpen, CalendarDays, CheckCircle2, GraduationCap, Pencil, Plus, Scale, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { AcademicYear, Grade, GradingScale, Semester, Subject } from '../../types';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Tabs,
  Textarea,
} from '../../components/ui';
import { formatDate } from '../../lib/utils';

type TabKey = 'grades' | 'years' | 'semesters' | 'subjects' | 'policy';

export default function AdminAcademics() {
  const { data, loading, error, reload } = useAdminData();
  const { push } = useToast();
  const [tab, setTab] = useState<TabKey>('grades');
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<'year' | 'semester' | 'subject' | 'policy' | null>(null);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [yearForm, setYearForm] = useState({ name: '', startDate: '', endDate: '', isCurrent: false });
  const [semesterForm, setSemesterForm] = useState({ academicYearId: '', label: 'First Semester', term: 1, isCurrent: false });
  const [subjectForm, setSubjectForm] = useState({ code: '', title: '', units: 3, yearLevel: 1 });
  const [policyForm, setPolicyForm] = useState({ name: '', passingGrade: 75, includeUnverified: false, includeIncomplete: false, bands: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<{ grade: Grade; decision: 'verified' | 'rejected' } | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [removing, setRemoving] = useState<{ kind: 'year' | 'semester' | 'subject'; id: string; label: string } | null>(null);

  if (loading || !data) return <Spinner label="Loading academic configuration" />;
  if (error) return <EmptyState icon={BookOpen} title="Could not load academic data" description={error} />;

  const pendingGrades = data.grades.filter((grade) => grade.status === 'pending').sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const activeScale = data.scales.find((scale) => scale.isActive) ?? data.scales[0];

  const openYear = (year?: AcademicYear) => {
    setEditingYear(year ?? null);
    setYearForm(year ? { name: year.name, startDate: year.startDate, endDate: year.endDate, isCurrent: year.isCurrent } : { name: '', startDate: '', endDate: '', isCurrent: false });
    setFormError(null);
    setModal('year');
  };

  const openSemester = (semester?: Semester) => {
    setEditingSemester(semester ?? null);
    setSemesterForm(
      semester
        ? { academicYearId: semester.academicYearId, label: semester.label, term: semester.term, isCurrent: semester.isCurrent }
        : { academicYearId: data.years.find((year) => year.isCurrent)?.id ?? data.years[0]?.id ?? '', label: 'First Semester', term: 1, isCurrent: false },
    );
    setFormError(null);
    setModal('semester');
  };

  const openSubject = (subject?: Subject) => {
    setEditingSubject(subject ?? null);
    setSubjectForm(subject ? { code: subject.code, title: subject.title, units: subject.units, yearLevel: subject.yearLevel } : { code: '', title: '', units: 3, yearLevel: 1 });
    setFormError(null);
    setModal('subject');
  };

  const openPolicy = () => {
    if (!activeScale) return;
    setPolicyForm({
      name: activeScale.name,
      passingGrade: activeScale.passingGrade,
      includeUnverified: activeScale.includeUnverified,
      includeIncomplete: activeScale.includeIncomplete,
      bands: JSON.stringify(activeScale.bands, null, 2),
    });
    setFormError(null);
    setModal('policy');
  };

  const saveYear = async () => {
    setFormError(null);
    if (!yearForm.name.trim() || !yearForm.startDate || !yearForm.endDate) {
      setFormError('Name, start date and end date are required.');
      return;
    }
    if (yearForm.endDate <= yearForm.startDate) {
      setFormError('End date must be after the start date.');
      return;
    }
    setBusy(true);
    try {
      if (yearForm.isCurrent) {
        await Promise.all(
          data.years.filter((year) => year.isCurrent && year.id !== editingYear?.id).map((year) => dataAdapter.update('academicYears', year.id, { isCurrent: false })),
        );
      }
      if (editingYear) await dataAdapter.update('academicYears', editingYear.id, yearForm);
      else await dataAdapter.create('academicYears', yearForm);
      await reload();
      push('Academic year saved.', 'success');
      setModal(null);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const saveSemester = async () => {
    setFormError(null);
    if (!semesterForm.academicYearId || !semesterForm.label.trim()) {
      setFormError('Academic year and semester label are required.');
      return;
    }
    setBusy(true);
    try {
      if (semesterForm.isCurrent) {
        await Promise.all(
          data.semesters.filter((semester) => semester.isCurrent && semester.id !== editingSemester?.id).map((semester) => dataAdapter.update('semesters', semester.id, { isCurrent: false })),
        );
      }
      const semesterPayload = { ...semesterForm, term: semesterForm.term as 1 | 2 | 3 };
      if (editingSemester) await dataAdapter.update('semesters', editingSemester.id, semesterPayload);
      else await dataAdapter.create('semesters', semesterPayload);
      await reload();
      push('Semester saved.', 'success');
      setModal(null);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const saveSubject = async () => {
    setFormError(null);
    if (!subjectForm.code.trim() || !subjectForm.title.trim()) {
      setFormError('Subject code and title are required.');
      return;
    }
    if (subjectForm.units <= 0) {
      setFormError('Units must be greater than zero.');
      return;
    }
    if (data.subjects.some((subject) => subject.code.toLowerCase() === subjectForm.code.trim().toLowerCase() && subject.id !== editingSubject?.id)) {
      setFormError('A subject with this code already exists.');
      return;
    }
    setBusy(true);
    try {
      if (editingSubject) await dataAdapter.update('subjects', editingSubject.id, subjectForm);
      else await dataAdapter.create('subjects', { ...subjectForm, createdAt: new Date().toISOString() });
      await reload();
      push('Subject saved.', 'success');
      setModal(null);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const savePolicy = async () => {
    setFormError(null);
    if (!activeScale) return;
    let bands: GradingScale['bands'];
    try {
      bands = JSON.parse(policyForm.bands);
      if (!Array.isArray(bands) || bands.length === 0) throw new Error('Bands must be a non-empty array.');
      for (const band of bands) {
        if (typeof band.min !== 'number' || typeof band.max !== 'number' || !band.label) throw new Error('Each band needs min, max and label.');
      }
    } catch (parseError) {
      setFormError(`Grading bands are invalid: ${errorMessage(parseError)}`);
      return;
    }
    setBusy(true);
    try {
      await dataAdapter.update('gradingScales', activeScale.id, {
        name: policyForm.name,
        passingGrade: Number(policyForm.passingGrade),
        includeUnverified: policyForm.includeUnverified,
        includeIncomplete: policyForm.includeIncomplete,
        bands,
        updatedAt: new Date().toISOString(),
      });
      await reload();
      push('Grading policy updated. Existing averages use the new policy immediately.', 'success');
      setModal(null);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const reviewGrade = async () => {
    if (!reviewing) return;
    setBusy(true);
    try {
      await dataAdapter.runAction('grade.review', {
        gradeId: reviewing.grade.id,
        decision: reviewing.decision,
        notes: reviewNotes,
      });
      await reload();
      push(`Grade ${reviewing.decision}.`, 'success');
      setReviewing(null);
      setReviewNotes('');
    } catch (reviewError) {
      push(errorMessage(reviewError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      if (removing.kind === 'year') await dataAdapter.remove('academicYears', removing.id);
      if (removing.kind === 'semester') await dataAdapter.remove('semesters', removing.id);
      if (removing.kind === 'subject') await dataAdapter.remove('subjects', removing.id);
      await reload();
      push('Record removed.', 'success');
      setRemoving(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const gradeSubject = (grade: Grade) => data.subjects.find((subject) => subject.id === grade.subjectId);
  const gradeStudent = (grade: Grade) => data.profiles.find((profile) => profile.id === grade.studentId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academic management"
        title="Academic configuration & grade verification"
        description="Maintain academic periods, subjects and the institutional grading policy. Averages recalculate from the active policy everywhere."
        actions={<Button variant="secondary" icon={Scale} onClick={openPolicy} disabled={!activeScale}>Edit grading policy</Button>}
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'grades', label: 'Grade review', count: pendingGrades.length },
          { key: 'years', label: 'Academic years', count: data.years.length },
          { key: 'semesters', label: 'Semesters', count: data.semesters.length },
          { key: 'subjects', label: 'Subjects', count: data.subjects.length },
          { key: 'policy', label: 'Grading policy' },
        ]}
      />

      {tab === 'grades' ? (
        <Card>
          <CardHeader
            title="Pending grade records"
            description="Student-submitted records stay unverified until confirmed here. Rejected records remain visible to the student."
            action={<Button size="sm" variant="ghost" onClick={() => void reload()}>Refresh</Button>}
          />
          <div className="overflow-x-auto">
            {pendingGrades.length === 0 ? (
              <div className="p-5">
                <EmptyState icon={CheckCircle2} title="No grades awaiting verification" description="All submitted grade records have been reviewed." />
              </div>
            ) : (
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Subject</th>
                    <th className="px-4 py-3 font-semibold">Period</th>
                    <th className="px-4 py-3 font-semibold">Grade</th>
                    <th className="px-4 py-3 font-semibold">Submitted</th>
                    <th className="px-4 py-3 text-right font-semibold">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pendingGrades.map((grade) => {
                    const subject = gradeSubject(grade);
                    const student = gradeStudent(grade);
                    const semester = data.semesters.find((entry) => entry.id === grade.semesterId);
                    return (
                      <tr key={grade.id}>
                        <td className="px-4 py-3 text-xs font-medium text-ink">{student?.firstName} {student?.lastName}</td>
                        <td className="px-4 py-3 text-xs text-ink-muted">{subject?.code} — {subject?.title}<span className="block text-[11px] text-ink-subtle">{subject?.units} units</span></td>
                        <td className="px-4 py-3 text-xs text-ink-muted">{semester?.label}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-ink">{grade.gradeValue ?? 'Incomplete'}</td>
                        <td className="px-4 py-3 text-xs text-ink-subtle">{formatDate(grade.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="ghost" icon={CheckCircle2} className="text-teal-700 hover:bg-teal-50" onClick={() => { setReviewing({ grade, decision: 'verified' }); setReviewNotes(''); }}>Verify</Button>
                            <Button size="sm" variant="ghost" icon={XCircle} className="text-rose-600 hover:bg-rose-50" onClick={() => { setReviewing({ grade, decision: 'rejected' }); setReviewNotes(''); }}>Reject</Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      ) : null}

      {tab === 'years' ? (
        <Card>
          <CardHeader title="Academic years" description="Only one year should be current at a time." action={<Button size="sm" icon={Plus} onClick={() => openYear()}>Add year</Button>} />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                <tr><th className="px-4 py-2.5 font-semibold">Name</th><th className="px-4 py-2.5 font-semibold">Start</th><th className="px-4 py-2.5 font-semibold">End</th><th className="px-4 py-2.5 font-semibold">Current</th><th className="px-4 py-2.5 text-right font-semibold">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...data.years].sort((a, b) => a.startDate.localeCompare(b.startDate)).map((year) => (
                  <tr key={year.id}>
                    <td className="px-4 py-2.5 text-xs font-medium text-ink">{year.name}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">{formatDate(year.startDate)}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">{formatDate(year.endDate)}</td>
                    <td className="px-4 py-2.5">{year.isCurrent ? <Badge tone="success">Current</Badge> : <span className="text-xs text-ink-subtle">—</span>}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openYear(year)} aria-label="Edit year" />
                        <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemoving({ kind: 'year', id: year.id, label: year.name })} aria-label="Delete year" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {tab === 'semesters' ? (
        <Card>
          <CardHeader title="Semesters" description="Semesters belong to an academic year and carry the term ordering." action={<Button size="sm" icon={Plus} onClick={() => openSemester()}>Add semester</Button>} />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                <tr><th className="px-4 py-2.5 font-semibold">Label</th><th className="px-4 py-2.5 font-semibold">Academic year</th><th className="px-4 py-2.5 font-semibold">Term</th><th className="px-4 py-2.5 font-semibold">Current</th><th className="px-4 py-2.5 text-right font-semibold">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.semesters.map((semester) => (
                  <tr key={semester.id}>
                    <td className="px-4 py-2.5 text-xs font-medium text-ink">{semester.label}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">{data.years.find((year) => year.id === semester.academicYearId)?.name ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">Term {semester.term}</td>
                    <td className="px-4 py-2.5">{semester.isCurrent ? <Badge tone="success">Current</Badge> : <span className="text-xs text-ink-subtle">—</span>}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openSemester(semester)} aria-label="Edit semester" />
                        <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemoving({ kind: 'semester', id: semester.id, label: semester.label })} aria-label="Delete semester" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {tab === 'subjects' ? (
        <Card>
          <CardHeader title="Subjects" description="Unit weights directly affect semester and cumulative averages." action={<Button size="sm" icon={Plus} onClick={() => openSubject()}>Add subject</Button>} />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                <tr><th className="px-4 py-2.5 font-semibold">Code</th><th className="px-4 py-2.5 font-semibold">Title</th><th className="px-4 py-2.5 font-semibold">Units</th><th className="px-4 py-2.5 font-semibold">Year level</th><th className="px-4 py-2.5 font-semibold">Grades</th><th className="px-4 py-2.5 text-right font-semibold">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...data.subjects].sort((a, b) => a.code.localeCompare(b.code)).map((subject) => (
                  <tr key={subject.id}>
                    <td className="px-4 py-2.5 text-xs font-medium text-ink">{subject.code}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">{subject.title}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">{subject.units}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">{subject.yearLevel}</td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">{data.grades.filter((grade) => grade.subjectId === subject.id).length}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openSubject(subject)} aria-label="Edit subject" />
                        <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemoving({ kind: 'subject', id: subject.id, label: `${subject.code} ${subject.title}` })} aria-label="Delete subject" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {tab === 'policy' && activeScale ? (
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader title="Active grading policy" description="Every academic average in the system follows this configuration." action={<Button size="sm" variant="secondary" icon={Pencil} onClick={openPolicy}>Edit policy</Button>} />
            <div className="space-y-3 p-5 text-sm">
              <p className="flex justify-between"><span className="text-ink-muted">Policy name</span><span className="font-medium text-ink">{activeScale.name}</span></p>
              <p className="flex justify-between"><span className="text-ink-muted">Passing grade</span><span className="font-medium text-ink">{activeScale.passingGrade}</span></p>
              <p className="flex justify-between"><span className="text-ink-muted">Include unverified grades</span><span className="font-medium text-ink">{activeScale.includeUnverified ? 'Yes' : 'No'}</span></p>
              <p className="flex justify-between"><span className="text-ink-muted">Include incomplete subjects</span><span className="font-medium text-ink">{activeScale.includeIncomplete ? 'Yes' : 'No'}</span></p>
              <p className="text-xs text-ink-subtle">Updated {formatDate(activeScale.updatedAt)}. Changes apply immediately to every average and report.</p>
              <div className="overflow-hidden rounded-lg border border-line">
                <table className="w-full text-left text-xs">
                  <thead className="bg-canvas-soft/70 uppercase tracking-wide text-ink-subtle">
                    <tr><th className="px-3 py-2">Band</th><th className="px-3 py-2">Range</th><th className="px-3 py-2">Remark</th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {activeScale.bands.map((band) => (
                      <tr key={`${band.min}-${band.max}`}>
                        <td className="px-3 py-2 font-medium text-ink-soft">{band.label}</td>
                        <td className="px-3 py-2 text-ink-muted">{band.min}–{band.max}</td>
                        <td className="px-3 py-2 text-ink-muted">{band.remark}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Averages at a glance" />
            <div className="space-y-2 p-5 text-xs text-ink-muted">
              <p className="rounded-lg bg-canvas-soft p-3"><strong className="text-ink">Semester average</strong> = Σ(grade × units) ÷ Σ(units) over included records.</p>
              <p className="rounded-lg bg-canvas-soft p-3"><strong className="text-ink">Cumulative average</strong> = the same formula across every semester.</p>
              <p className="rounded-lg bg-canvas-soft p-3">Pending and incomplete records are excluded unless the policy explicitly opts in. Rejected records are always excluded.</p>
              <p className="rounded-lg bg-amber-50 p-3 text-amber-800">Changing the policy changes historical averages. Document policy changes through your institution’s approval process.</p>
            </div>
          </Card>
        </div>
      ) : null}

      <Modal open={modal === 'year'} onClose={() => setModal(null)} title={editingYear ? 'Edit academic year' : 'Add academic year'} footer={<><Button variant="secondary" onClick={() => setModal(null)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void saveYear()}>Save year</Button></>}>
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Field label="Name" required><Input value={yearForm.name} onChange={(event) => setYearForm((current) => ({ ...current, name: event.target.value }))} placeholder="AY 2027–2028" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" required><Input type="date" value={yearForm.startDate} onChange={(event) => setYearForm((current) => ({ ...current, startDate: event.target.value }))} /></Field>
            <Field label="End date" required><Input type="date" value={yearForm.endDate} onChange={(event) => setYearForm((current) => ({ ...current, endDate: event.target.value }))} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" className="h-4 w-4 rounded border-line-strong text-brand-600" checked={yearForm.isCurrent} onChange={(event) => setYearForm((current) => ({ ...current, isCurrent: event.target.checked }))} />
            Mark as the current academic year
          </label>
        </div>
      </Modal>

      <Modal open={modal === 'semester'} onClose={() => setModal(null)} title={editingSemester ? 'Edit semester' : 'Add semester'} footer={<><Button variant="secondary" onClick={() => setModal(null)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void saveSemester()}>Save semester</Button></>}>
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Field label="Academic year" required>
            <Select value={semesterForm.academicYearId} onChange={(event) => setSemesterForm((current) => ({ ...current, academicYearId: event.target.value }))}>
              {data.years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Label" required><Input value={semesterForm.label} onChange={(event) => setSemesterForm((current) => ({ ...current, label: event.target.value }))} /></Field>
            <Field label="Term" required>
              <Select value={semesterForm.term} onChange={(event) => setSemesterForm((current) => ({ ...current, term: Number(event.target.value) }))}>
                <option value={1}>Term 1</option><option value={2}>Term 2</option><option value={3}>Term 3 / Summer</option>
              </Select>
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" className="h-4 w-4 rounded border-line-strong text-brand-600" checked={semesterForm.isCurrent} onChange={(event) => setSemesterForm((current) => ({ ...current, isCurrent: event.target.checked }))} />
            Mark as the current semester
          </label>
        </div>
      </Modal>

      <Modal open={modal === 'subject'} onClose={() => setModal(null)} title={editingSubject ? 'Edit subject' : 'Add subject'} footer={<><Button variant="secondary" onClick={() => setModal(null)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void saveSubject()}>Save subject</Button></>}>
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-[0.6fr_1.4fr]">
            <Field label="Code" required><Input value={subjectForm.code} onChange={(event) => setSubjectForm((current) => ({ ...current, code: event.target.value }))} placeholder="IT 306" /></Field>
            <Field label="Title" required><Input value={subjectForm.title} onChange={(event) => setSubjectForm((current) => ({ ...current, title: event.target.value }))} placeholder="Capstone Project 2" /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Units / credits" required><Input type="number" step="0.5" min={0.5} value={subjectForm.units} onChange={(event) => setSubjectForm((current) => ({ ...current, units: Number(event.target.value) }))} /></Field>
            <Field label="Year level"><Select value={subjectForm.yearLevel} onChange={(event) => setSubjectForm((current) => ({ ...current, yearLevel: Number(event.target.value) }))}>{[1, 2, 3, 4, 5].map((level) => <option key={level} value={level}>Year {level}</option>)}</Select></Field>
          </div>
        </div>
      </Modal>

      <Modal open={modal === 'policy'} onClose={() => setModal(null)} title="Edit grading policy" description="Bands and inclusion rules are stored with the scale and applied to every calculation." size="lg" footer={<><Button variant="secondary" onClick={() => setModal(null)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void savePolicy()}>Save policy</Button></>}>
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Field label="Policy name" required><Input value={policyForm.name} onChange={(event) => setPolicyForm((current) => ({ ...current, name: event.target.value }))} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Passing grade" required><Input type="number" min={0} max={100} value={policyForm.passingGrade} onChange={(event) => setPolicyForm((current) => ({ ...current, passingGrade: Number(event.target.value) }))} /></Field>
            <div className="space-y-2 pt-6">
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" className="h-4 w-4 rounded border-line-strong text-brand-600" checked={policyForm.includeUnverified} onChange={(event) => setPolicyForm((current) => ({ ...current, includeUnverified: event.target.checked }))} />
                Include unverified grades in averages
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" className="h-4 w-4 rounded border-line-strong text-brand-600" checked={policyForm.includeIncomplete} onChange={(event) => setPolicyForm((current) => ({ ...current, includeIncomplete: event.target.checked }))} />
                Include incomplete subjects
              </label>
            </div>
          </div>
          <Field label="Grade bands (JSON)" hint="min, max, label, remark">
            <Textarea rows={10} className="font-mono text-xs" value={policyForm.bands} onChange={(event) => setPolicyForm((current) => ({ ...current, bands: event.target.value }))} />
          </Field>
          <Alert tone="warning">
            Changing inclusion rules or bands changes historical averages immediately. Keep a record of approvals outside the
            system before saving.
          </Alert>
        </div>
      </Modal>

      <Modal open={Boolean(reviewing)} onClose={() => setReviewing(null)} title={reviewing?.decision === 'verified' ? 'Verify grade record' : 'Reject grade record'} size="sm" footer={<><Button variant="secondary" onClick={() => setReviewing(null)} disabled={busy}>Cancel</Button><Button variant={reviewing?.decision === 'rejected' ? 'danger' : 'primary'} loading={busy} onClick={() => void reviewGrade()}>{reviewing?.decision === 'verified' ? 'Verify grade' : 'Reject record'}</Button></>}>
        <div className="space-y-3">
          <p className="text-sm text-ink-muted">
            {gradeStudent(reviewing?.grade ?? ({} as Grade))?.firstName} {gradeStudent(reviewing?.grade ?? ({} as Grade))?.lastName} ·{' '}
            {gradeSubject(reviewing?.grade ?? ({} as Grade))?.code} · {reviewing?.grade.gradeValue ?? 'Incomplete'}
          </p>
          <Field label="Review note" hint="recorded with the decision">
            <Textarea rows={3} value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} placeholder={reviewing?.decision === 'verified' ? 'Checked against the registrar record.' : 'Explain why the record cannot be accepted.'} />
          </Field>
          <Alert tone={reviewing?.decision === 'rejected' ? 'danger' : 'info'}>
            {reviewing?.decision === 'verified'
              ? 'Verified grades are included in averages under the active policy and become read-only for the student.'
              : 'Rejected records stay visible to the student with your note but are excluded from every average.'}
          </Alert>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Delete ${removing?.kind ?? 'record'}?`}
        message={`${removing?.label ?? ''} will be removed. Records referenced by grades or semesters should be deactivated instead of deleted, or those records will lose their labels.`}
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      />

      <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
        <GraduationCap className="h-3.5 w-3.5" /> {data.years.length} years · {data.semesters.length} semesters · {data.subjects.length} subjects · {data.grades.length} grade records
      </p>
      <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
        <CalendarDays className="h-3.5 w-3.5" /> Current: {data.years.find((year) => year.isCurrent)?.name ?? 'not set'} / {data.semesters.find((semester) => semester.isCurrent)?.label ?? 'not set'}
      </p>
      <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
        <ShieldCheck className="h-3.5 w-3.5" /> {pendingGrades.length} pending · {data.grades.filter((grade) => grade.status === 'verified').length} verified · {data.grades.filter((grade) => grade.status === 'rejected').length} rejected
      </p>
    </div>
  );
}
