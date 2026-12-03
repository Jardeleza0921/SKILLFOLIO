import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  CircleDashed,
  Clock3,
  ExternalLink,
  PlayCircle,
  RefreshCw,
  Send,
  Sparkles,
  Target,
} from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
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
  ConfirmDialog,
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
import { PROFICIENCY_LEVELS } from '../../shared/constants';
import { formatDate } from '../../lib/utils';

const tierOrder: DevelopmentActivity['tier'][] = ['foundation', 'core', 'advanced'];

const tierLabels: Record<DevelopmentActivity['tier'], string> = {
  foundation: 'Foundation',
  core: 'Core',
  advanced: 'Advanced / Stretch',
};

export default function StudentDevelopment() {
  const { data, loading, refresh, preferredCareer, activePlan, planActivities, development } = useWorkspace();
  const { push } = useToast();
  const [selected, setSelected] = useState<DevelopmentActivity | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmGenerate, setConfirmGenerate] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [reflection, setReflection] = useState('');
  const [postLevel, setPostLevel] = useState('');
  const [evaluationNotes, setEvaluationNotes] = useState<string[] | null>(null);
  const [improvement, setImprovement] = useState<boolean | null>(null);

  const grouped = useMemo(() => {
    const groups = new Map<DevelopmentActivity['tier'], DevelopmentActivity[]>();
    for (const tier of tierOrder) groups.set(tier, []);
    for (const activity of planActivities) groups.get(activity.tier)?.push(activity);
    return groups;
  }, [planActivities]);

  if (loading || !data) return <Spinner label="Loading development plan" />;

  const openActivity = (activity: DevelopmentActivity) => {
    setSelected(activity);
    setAnswers([]);
    setEvidenceUrl(activity.evidenceUrl ?? '');
    setReflection(activity.reflection ?? '');
    setPostLevel('');
    setError(null);
    setEvaluationNotes(null);
    setImprovement(null);
  };

  const generate = async () => {
    if (!preferredCareer) return;
    setBusy(true);
    try {
      const result = await dataAdapter.runAction<{ activityCount: number }>('development.generate', { careerId: preferredCareer.id });
      await refresh();
      push(`Plan generated with ${result.activityCount} activities from your current gaps.`, 'success');
      setConfirmGenerate(false);
    } catch (generateError) {
      push(errorMessage(generateError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const startActivity = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await dataAdapter.runAction('development.update', { activityId: selected.id });
      await refresh();
      push('Activity marked in progress.', 'success');
      setSelected({ ...selected, status: 'in_progress', progressPct: 40 });
    } catch (startError) {
      push(errorMessage(startError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const submitCompletion = async () => {
    if (!selected) return;
    setError(null);
    if (selected.knowledgeCheck && answers.length === 0) {
      setError('Answer the knowledge check before submitting.');
      return;
    }
    if (!evidenceUrl.trim()) {
      setError('Add a link to your practical evidence (repository, report or recording).');
      return;
    }
    if (reflection.trim().length < 20) {
      setError('Write a reflection of at least 20 characters describing what you built and what you learned.');
      return;
    }
    setBusy(true);
    try {
      const result = await dataAdapter.runAction<{ improvementDemonstrated: boolean; notes: string[]; knowledgeCheckScore: number | null; status: string }>(
        'development.update',
        {
          activityId: selected.id,
          knowledgeCheckAnswers: answers,
          evidenceUrl: evidenceUrl.trim(),
          reflection: reflection.trim(),
          postAssessmentLevel: postLevel === '' ? null : Number(postLevel),
        },
      );
      await refresh();
      setEvaluationNotes(result.notes);
      setImprovement(result.improvementDemonstrated);
      push(
        result.improvementDemonstrated
          ? 'Improvement demonstrated and recorded. Your competency level has been updated.'
          : 'Evidence saved. Completion is recorded but no level was credited yet — read the notes.',
        result.improvementDemonstrated ? 'success' : 'warning',
      );
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  };

  const statusTone = (status: DevelopmentActivity['status']) =>
    status === 'completed' ? 'success' : status === 'in_progress' ? 'brand' : 'neutral';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Skill development program"
        title={activePlan ? activePlan.title : 'Your development plan'}
        description={
          preferredCareer
            ? `Activities target the gaps between your evidenced competencies and ${preferredCareer.title}. Completing a checkbox alone never awards a competency level.`
            : 'Choose a preferred career and run validation to generate a targeted plan.'
        }
        actions={
          <>
            <Button variant="secondary" icon={Sparkles} onClick={() => setConfirmGenerate(true)} disabled={!preferredCareer}>
              {activePlan ? 'Regenerate plan' : 'Generate plan'}
            </Button>
            <Link to="/app/career-validation"><Button variant="ghost" icon={Target}>Validation</Button></Link>
          </>
        }
      />

      {!preferredCareer ? (
        <Alert tone="info" title="No preferred career selected">
          A development plan is built from the gaps of a chosen career. Open the career explorer to choose one and validate it first.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Activities', value: development.total, tone: 'text-navy-900' },
          { label: 'Completed', value: development.completed, tone: 'text-teal-700' },
          { label: 'In progress', value: development.inProgress, tone: 'text-brand-700' },
          { label: 'Pending', value: development.pending, tone: 'text-navy-500' },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{item.label}</p>
            <p className={`mt-1 font-display text-2xl font-semibold ${item.tone}`}>{item.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-navy-900">Plan completion</p>
            <p className="text-xs text-navy-400">{development.breakdown.summary}</p>
          </div>
          <span className="font-display text-xl font-semibold text-teal-600">{development.percent}%</span>
        </div>
        <ProgressBar value={development.percent} className="mt-3" />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {tierOrder.map((tier) => {
            const entry = development.byTier[tier];
            return (
              <div key={tier} className="rounded-lg bg-navy-50/70 px-3 py-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-navy-400">
                  <span>{tierLabels[tier]}</span>
                  <span>{entry ? `${entry.completed}/${entry.total}` : '0/0'}</span>
                </div>
                <ProgressBar value={entry ? (entry.completed / Math.max(1, entry.total)) * 100 : 0} tone="teal" className="mt-1.5 h-1.5" />
              </div>
            );
          })}
        </div>
      </Card>

      {planActivities.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={Sparkles}
            title="No development activities yet"
            description={
              preferredCareer
                ? 'Generate a plan to receive foundation, core and advanced activities targeted at your current gaps.'
                : 'Select a preferred career first, then generate the plan from your validation gaps.'
            }
            action={
              preferredCareer ? (
                <Button size="sm" icon={Sparkles} onClick={() => setConfirmGenerate(true)}>Generate plan</Button>
              ) : (
                <Link to="/app/careers"><Button size="sm" variant="secondary">Explore careers</Button></Link>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {tierOrder.map((tier) => {
            const activities = grouped.get(tier) ?? [];
            if (activities.length === 0) return null;
            return (
              <div key={tier}>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-navy-900">{tierLabels[tier]}</h2>
                  <span className="text-xs text-navy-400">{activities.filter((activity) => activity.status === 'completed').length}/{activities.length} complete</span>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  {activities.map((activity) => (
                    <Card key={activity.id} className="flex flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={statusTone(activity.status)}>{activity.status.replace('_', ' ')}</Badge>
                          <Badge tone="neutral">{activity.difficulty}</Badge>
                          {activity.knowledgeCheck ? <Badge tone="brand">Knowledge check</Badge> : null}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-navy-400"><Clock3 className="h-3 w-3" /> {activity.durationHours}h</span>
                      </div>
                      <h3 className="mt-2 font-display text-sm font-semibold text-navy-900">{activity.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-navy-500">{activity.description}</p>
                      <p className="mt-2 text-[11px] font-medium text-brand-700">{data.domains.find((domain) => domain.id === activity.domainId)?.name}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                        <span className="text-[11px] text-navy-400">
                          {activity.status === 'completed' ? `Completed ${formatDate(activity.completedAt)}` : `${activity.progressPct}% evidence readiness`}
                        </span>
                        <Button size="sm" variant="secondary" onClick={() => openActivity(activity)}>
                          {activity.status === 'completed' ? 'Review' : 'Open activity'}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader title="How improvement is credited" />
        <div className="grid gap-3 p-5 text-xs leading-relaxed text-navy-600 sm:grid-cols-3">
          <div className="rounded-lg bg-navy-50 p-3">
            <p className="font-semibold text-navy-800">1. Knowledge check</p>
            <p className="mt-1 text-navy-500">Score 70% or higher on the activity check.</p>
          </div>
          <div className="rounded-lg bg-navy-50 p-3">
            <p className="font-semibold text-navy-800">2. Practical evidence</p>
            <p className="mt-1 text-navy-500">Provide a working link and a reflection of at least 20 characters.</p>
          </div>
          <div className="rounded-lg bg-navy-50 p-3">
            <p className="font-semibold text-navy-800">3. Post-assessment</p>
            <p className="mt-1 text-navy-500">A linked post-assessment can credit the demonstrated level directly.</p>
          </div>
        </div>
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? 'Activity'}
        description={selected ? `${tierLabels[selected.tier]} · ${selected.difficulty} · about ${selected.durationHours} hours` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>
            {selected && selected.status !== 'completed' ? (
              <>
                <Button variant="ghost" icon={PlayCircle} loading={busy} onClick={() => void startActivity()}>Mark in progress</Button>
                <Button icon={Send} loading={busy} onClick={() => void submitCompletion()}>Submit evidence</Button>
              </>
            ) : null}
          </>
        }
      >
        {selected ? (
          <div className="space-y-5">
            {error ? <Alert tone="danger">{error}</Alert> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-navy-50 p-3 text-xs">
                <p className="font-semibold text-navy-800">Target competency</p>
                <p className="mt-0.5 text-navy-500">{data.domains.find((domain) => domain.id === selected.domainId)?.name}</p>
              </div>
              <div className="rounded-lg bg-navy-50 p-3 text-xs">
                <p className="font-semibold text-navy-800">Evidence requirement</p>
                <p className="mt-0.5 text-navy-500">{selected.evidenceRequirements}</p>
              </div>
            </div>

            <section>
              <h3 className="text-sm font-semibold text-navy-900">Learning objectives</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-navy-600">
                {selected.objectives.map((objective) => <li key={objective}>{objective}</li>)}
              </ul>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-navy-900">Instructions</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-navy-600">{selected.instructions}</p>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-navy-900">Completion criteria</h3>
              <p className="mt-1.5 rounded-lg bg-navy-50 px-3 py-2 text-xs leading-relaxed text-navy-600">{selected.completionCriteria}</p>
            </section>

            {selected.knowledgeCheck ? (
              <section>
                <h3 className="text-sm font-semibold text-navy-900">Knowledge check</h3>
                <p className="mt-1.5 text-xs text-navy-600">{selected.knowledgeCheck.question}</p>
                <div className="mt-2 space-y-1.5">
                  {selected.knowledgeCheck.options.map((option, optionIndex) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setAnswers([optionIndex])}
                      className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                        answers[0] === optionIndex ? 'border-brand-500 bg-brand-50 text-navy-900' : 'border-navy-100 text-navy-600 hover:bg-navy-50'
                      }`}
                    >
                      <span className={`h-3.5 w-3.5 rounded-full border ${answers[0] === optionIndex ? 'border-brand-600 bg-brand-600' : 'border-navy-300'}`} />
                      {option}
                    </button>
                  ))}
                </div>
                {selected.knowledgeCheckScore !== null ? (
                  <p className="mt-2 text-[11px] text-navy-400">Previously recorded score: {selected.knowledgeCheckScore}%</p>
                ) : null}
              </section>
            ) : null}

            <section className="space-y-3">
              <Field label="Evidence link" required hint="repository, report, recording">
                <Input value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.target.value)} placeholder="https://…" />
              </Field>
              <Field label="Reflection" required hint={`${reflection.length} characters, minimum 20`}>
                <Textarea rows={3} value={reflection} onChange={(event) => setReflection(event.target.value)} placeholder="What did you build, what went wrong, and what would you do differently?" />
              </Field>
              <Field label="Post-assessment result" hint="optional: demonstrated level after this activity">
                <Select value={postLevel} onChange={(event) => setPostLevel(event.target.value)}>
                  <option value="">No post-assessment yet</option>
                  {PROFICIENCY_LEVELS.map((level) => (
                    <option key={level.level} value={level.level}>{level.label}</option>
                  ))}
                </Select>
              </Field>
            </section>

            {evaluationNotes ? (
              <Alert tone={improvement ? 'success' : 'warning'} title={improvement ? 'Improvement demonstrated' : 'No level credited yet'}>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {evaluationNotes.map((note) => <li key={note}>{note}</li>)}
                </ul>
              </Alert>
            ) : null}

            {selected.status === 'completed' ? (
              <div className="flex items-start gap-2 rounded-lg bg-teal-50 px-3 py-2 text-xs text-teal-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                Completed {formatDate(selected.completedAt)}. {selected.evidenceUrl ? (
                  <a href={selected.evidenceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline">
                    View evidence <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmGenerate}
        title="Generate a new development plan?"
        message="Your current active plan will be archived and replaced with activities built from your latest gaps. Previous progress records are kept in your history."
        confirmLabel="Generate plan"
        loading={busy}
        onConfirm={() => void generate()}
        onCancel={() => setConfirmGenerate(false)}
      />

      <p className="flex items-center gap-2 text-xs text-navy-400">
        <CircleDashed className="h-3.5 w-3.5" />
        Activity completion is tracked separately from demonstrated competency. Read the notes on every submission.
        <Link to="/app/assessment" className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
          Take a post-assessment <ArrowRight className="h-3 w-3" />
        </Link>
      </p>
    </div>
  );
}
