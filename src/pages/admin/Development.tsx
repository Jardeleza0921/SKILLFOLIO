import { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Plus, Sparkles, Target } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { DevelopmentActivity } from '../../types';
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
  ProgressBar,
  Select,
  Spinner,
  Textarea,
} from '../../components/ui';
import { formatDate } from '../../lib/utils';

const blankForm = {
  planId: '',
  title: '',
  domainId: '',
  description: '',
  objectives: '',
  difficulty: 'intermediate',
  tier: 'core',
  durationHours: 6,
  instructions: '',
  completionCriteria: '',
  evidenceRequirements: '',
  checkQuestion: '',
  checkOptions: '',
  checkCorrect: 0,
};

export default function AdminDevelopment() {
  const { data, loading, error, reload } = useAdminData();
  const { push } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const plansWithStudents = useMemo(() => {
    if (!data) return [];
    return data.plans.map((plan) => ({
      plan,
      student: data.profiles.find((profile) => profile.id === plan.studentId),
      activities: data.activities.filter((activity) => activity.planId === plan.id),
    }));
  }, [data]);

  const activities = useMemo(() => {
    if (!data) return [];
    return [...data.activities]
      .filter((activity) => (statusFilter === 'all' ? true : activity.status === statusFilter))
      .sort((a, b) => (a.startedAt ?? a.id) < (b.startedAt ?? b.id) ? 1 : -1);
  }, [data, statusFilter]);

  if (loading || !data) return <Spinner label="Loading development programs" />;
  if (error) return <EmptyState icon={Sparkles} title="Could not load development data" description={error} />;

  const completion = data.activities.length
    ? Math.round((data.activities.filter((activity) => activity.status === 'completed').length / data.activities.length) * 100)
    : 0;

  const openCreate = () => {
    const activePlan = data.plans.find((plan) => plan.status === 'active') ?? data.plans[0];
    setForm({ ...blankForm, planId: activePlan?.id ?? '', domainId: data.domains[0]?.id ?? '' });
    setFormError(null);
    setModalOpen(true);
  };

  const save = async () => {
    setFormError(null);
    if (!form.planId || !form.title.trim() || !form.domainId) {
      setFormError('Choose a plan, a title and a target competency domain.');
      return;
    }
    if (form.description.trim().length < 20 || !form.instructions.trim() || !form.completionCriteria.trim()) {
      setFormError('Provide a description (20+ characters), instructions and completion criteria.');
      return;
    }
    const plan = data.plans.find((entry) => entry.id === form.planId);
    if (!plan) {
      setFormError('Select a valid development plan.');
      return;
    }
    const checkOptions = form.checkOptions.split('\n').map((entry) => entry.trim()).filter(Boolean);
    if (form.checkQuestion.trim() && checkOptions.length < 2) {
      setFormError('A knowledge check needs a question and at least two options.');
      return;
    }
    setBusy(true);
    try {
      const activity = await dataAdapter.create('developmentActivities', {
        planId: plan.id,
        studentId: plan.studentId,
        title: form.title.trim(),
        domainId: form.domainId,
        description: form.description.trim(),
        objectives: form.objectives.split('\n').map((entry) => entry.trim()).filter(Boolean),
        difficulty: form.difficulty as DevelopmentActivity['difficulty'],
        tier: form.tier as DevelopmentActivity['tier'],
        durationHours: Number(form.durationHours) || 1,
        instructions: form.instructions.trim(),
        completionCriteria: form.completionCriteria.trim(),
        knowledgeCheck: form.checkQuestion.trim()
          ? { question: form.checkQuestion.trim(), options: checkOptions, correctIndex: Number(form.checkCorrect) }
          : null,
        evidenceRequirements: form.evidenceRequirements.trim() || 'Provide a link to the practical output.',
        status: 'pending',
        progressPct: 0,
        order: data.activities.filter((entry) => entry.planId === plan.id).length + 1,
      } as Partial<DevelopmentActivity>);
      await dataAdapter.create('developmentProgress', {
        activityId: activity.id,
        studentId: plan.studentId,
        status: 'pending',
        progressPct: 0,
        updatedAt: new Date().toISOString(),
      });
      await reload();
      push('Development activity created and assigned.', 'success');
      setModalOpen(false);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Development program management"
        title="Learning activities & progress"
        description="Create targeted activities, configure knowledge checks and monitor demonstrated progress. Completion only counts when evidence supports it."
        actions={<Button icon={Plus} onClick={openCreate} disabled={data.plans.length === 0}>Add activity</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Development plans', value: data.plans.length },
          { label: 'Activities', value: data.activities.length },
          { label: 'Completed', value: data.activities.filter((activity) => activity.status === 'completed').length },
          { label: 'Completion rate', value: `${completion}%` },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-navy-900">{stat.value}</p>
          </Card>
        ))}
      </div>

      {data.plans.length === 0 ? (
        <Alert tone="info" title="No development plans yet">
          Plans are generated by students from career validation gaps. Once a student creates one, their activities appear here.
        </Alert>
      ) : (
        <Card>
          <CardHeader title="Student plans" description="Progress is measured from evidence-backed activity completion." />
          <div className="divide-y divide-navy-50">
            {plansWithStudents.map(({ plan, student, activities: planActivities }) => {
              const completed = planActivities.filter((activity) => activity.status === 'completed').length;
              return (
                <div key={plan.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-navy-900">{student ? `${student.firstName} ${student.lastName}` : 'Unknown student'} · {plan.title}</p>
                    <p className="text-[11px] text-navy-400">{planActivities.length} activities · created {formatDate(plan.createdAt)} · {plan.status}</p>
                  </div>
                  <div className="flex w-full items-center gap-3 sm:w-64">
                    <ProgressBar value={planActivities.length ? (completed / planActivities.length) * 100 : 0} className="flex-1" />
                    <span className="text-xs font-semibold text-navy-700">{completed}/{planActivities.length}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Activity progress"
          description="Review the evidence students submitted. Verification of evidence happens from the competency page."
          action={
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-9 w-auto text-xs">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </Select>
          }
        />
        <div className="overflow-x-auto">
          {activities.length === 0 ? (
            <div className="p-5"><EmptyState icon={Sparkles} title="No activities in this view" description="Adjust the filter or create an activity for a student plan." /></div>
          ) : (
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="bg-navy-50/70 text-[11px] uppercase tracking-wide text-navy-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Activity</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Domain</th>
                  <th className="px-4 py-3 font-semibold">Tier</th>
                  <th className="px-4 py-3 font-semibold">Check</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {activities.map((activity) => {
                  const student = data.profiles.find((profile) => profile.id === activity.studentId);
                  return (
                    <tr key={activity.id}>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-navy-800">{activity.title}</p>
                        <p className="text-[11px] text-navy-400">{activity.durationHours}h · {activity.difficulty}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-navy-600">{student ? `${student.firstName} ${student.lastName}` : '—'}</td>
                      <td className="px-4 py-3 text-xs text-navy-500">{data.domains.find((domain) => domain.id === activity.domainId)?.name}</td>
                      <td className="px-4 py-3 text-xs text-navy-500">{activity.tier}</td>
                      <td className="px-4 py-3 text-xs text-navy-500">{activity.knowledgeCheckScore !== null && activity.knowledgeCheckScore !== undefined ? `${activity.knowledgeCheckScore}%` : '—'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={activity.status === 'completed' ? 'success' : activity.status === 'in_progress' ? 'brand' : 'neutral'}>{activity.status.replace('_', ' ')}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {activity.evidenceUrl ? (
                          <a href={activity.evidenceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline">
                            Open <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-[11px] text-navy-300">None</span>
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

      <Alert tone="info" title="Completion is not mastery">
        An activity marked complete only counts toward plan progress. Crediting a competency level requires a passed knowledge
        check plus accepted evidence, or a linked post-assessment that demonstrates the higher level.
      </Alert>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create development activity"
        description="Activities are assigned to an existing student plan."
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setModalOpen(false)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void save()}>Create activity</Button></>}
      >
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Field label="Student plan" required>
            <Select value={form.planId} onChange={(event) => {
              const plan = data.plans.find((entry) => entry.id === event.target.value);
              setForm((current) => ({ ...current, planId: event.target.value, domainId: current.domainId || data.domains[0]?.id || '' }));
              if (plan) setForm((current) => ({ ...current, planId: plan.id }));
            }}>
              <option value="">Select a plan</option>
              {data.plans.map((plan) => {
                const student = data.profiles.find((profile) => profile.id === plan.studentId);
                return <option key={plan.id} value={plan.id}>{student ? `${student.firstName} ${student.lastName}` : plan.studentId} — {plan.title}</option>;
              })}
            </Select>
          </Field>
          <Field label="Activity title" required><Input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></Field>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Domain" required>
              <Select value={form.domainId} onChange={(event) => setForm((current) => ({ ...current, domainId: event.target.value }))}>
                {data.domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.name}</option>)}
              </Select>
            </Field>
            <Field label="Tier">
              <Select value={form.tier} onChange={(event) => setForm((current) => ({ ...current, tier: event.target.value }))}>
                <option value="foundation">Foundation</option>
                <option value="core">Core</option>
                <option value="advanced">Advanced</option>
              </Select>
            </Field>
            <Field label="Difficulty">
              <Select value={form.difficulty} onChange={(event) => setForm((current) => ({ ...current, difficulty: event.target.value }))}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </Field>
            <Field label="Hours"><Input type="number" min={1} value={form.durationHours} onChange={(event) => setForm((current) => ({ ...current, durationHours: Number(event.target.value) }))} /></Field>
          </div>
          <Field label="Description" required><Textarea rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} /></Field>
          <Field label="Learning objectives" hint="one per line"><Textarea rows={2} value={form.objectives} onChange={(event) => setForm((current) => ({ ...current, objectives: event.target.value }))} /></Field>
          <Field label="Instructions" required><Textarea rows={3} value={form.instructions} onChange={(event) => setForm((current) => ({ ...current, instructions: event.target.value }))} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Completion criteria" required><Textarea rows={2} value={form.completionCriteria} onChange={(event) => setForm((current) => ({ ...current, completionCriteria: event.target.value }))} /></Field>
            <Field label="Evidence requirements"><Textarea rows={2} value={form.evidenceRequirements} onChange={(event) => setForm((current) => ({ ...current, evidenceRequirements: event.target.value }))} /></Field>
          </div>
          <div className="rounded-lg border border-navy-100 p-3">
            <p className="text-sm font-semibold text-navy-900">Optional knowledge check</p>
            <p className="text-[11px] text-navy-400">A student needs 70% or higher to count this check toward a level.</p>
            <div className="mt-2 space-y-3">
              <Field label="Question"><Input value={form.checkQuestion} onChange={(event) => setForm((current) => ({ ...current, checkQuestion: event.target.value }))} /></Field>
              <Field label="Options" hint="one per line"><Textarea rows={3} value={form.checkOptions} onChange={(event) => setForm((current) => ({ ...current, checkOptions: event.target.value }))} /></Field>
              <Field label="Correct option number">
                <Input type="number" min={1} value={form.checkCorrect + 1} onChange={(event) => setForm((current) => ({ ...current, checkCorrect: Math.max(0, Number(event.target.value) - 1) }))} />
              </Field>
            </div>
          </div>
        </div>
      </Modal>

      <p className="flex items-center gap-1.5 text-xs text-navy-400"><Target className="h-3.5 w-3.5" /> {data.plans.filter((plan) => plan.status === 'active').length} active plan(s) · {data.activities.filter((activity) => activity.status === 'in_progress').length} activity in progress <CheckCircle2 className="ml-2 h-3.5 w-3.5" /> {data.activities.filter((activity) => activity.status === 'completed').length} completed</p>
    </div>
  );
}
