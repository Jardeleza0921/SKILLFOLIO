import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Eye,
  FileCheck2,
  Lock,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useAuth, errorMessage } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { dataAdapter } from '../../services';
import type { Question, QuestionStatus, QuestionType, Questionnaire } from '../../types';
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
  Textarea,
  Toggle,
} from '../../components/ui';
import { formatDate } from '../../lib/utils';

const workflow: { status: QuestionStatus; label: string; next?: QuestionStatus }[] = [
  { status: 'draft', label: 'Draft', next: 'technical_review' },
  { status: 'technical_review', label: 'Technical review', next: 'validation_review' },
  { status: 'validation_review', label: 'Validation review', next: 'approved' },
  { status: 'approved', label: 'Approved', next: undefined },
  { status: 'published', label: 'Published', next: undefined },
  { status: 'archived', label: 'Archived', next: undefined },
];

const optionScores = [0, 1, 2, 3, 4];

function blankQuestion(questionnaireId: string, domainId: string, order: number): Omit<Question, 'id'> {
  return {
    questionnaireId,
    domainId,
    skillId: null,
    type: 'single',
    prompt: '',
    hint: '',
    weight: 1,
    maxSelections: 2,
    enabled: true,
    order,
    options: [
      { id: `${questionnaireId}_new_o1`, questionId: '', label: 'No experience', score: 0, order: 1 },
      { id: `${questionnaireId}_new_o2`, questionId: '', label: 'Guided practice only', score: 1, order: 2 },
      { id: `${questionnaireId}_new_o3`, questionId: '', label: 'Independent use', score: 3, order: 3 },
    ],
  };
}

export default function AdminQuestionnaires() {
  const { data, loading, error, reload } = useAdminData();
  const { user } = useAuth();
  const { push } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ title: '', description: '' });
  const [questionOpen, setQuestionOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [questionForm, setQuestionForm] = useState<Omit<Question, 'id'> | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [changeNote, setChangeNote] = useState('');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsForm, setDetailsForm] = useState({ title: '', description: '' });
  const [removingQuestion, setRemovingQuestion] = useState<Question | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const selected = useMemo(
    () => data?.questionnaires.find((questionnaire) => questionnaire.id === selectedId) ?? null,
    [data, selectedId],
  );
  const questions = useMemo(
    () => (data && selected ? data.questions.filter((question) => question.questionnaireId === selected.id).sort((a, b) => a.order - b.order) : []),
    [data, selected],
  );
  const versions = useMemo(
    () => (data && selected ? data.versions.filter((version) => version.questionnaireId === selected.id).sort((a, b) => b.version - a.version) : []),
    [data, selected],
  );

  if (loading || !data) return <Spinner label="Loading questionnaire management" />;
  if (error) return <EmptyState icon={ClipboardCheck} title="Could not load questionnaires" description={error} />;

  const openCreate = () => {
    setCreateForm({ title: '', description: '' });
    setFormError(null);
    setCreateOpen(true);
  };

  const createQuestionnaire = async () => {
    setFormError(null);
    if (!createForm.title.trim() || createForm.description.trim().length < 20) {
      setFormError('Add a title and a description of at least 20 characters.');
      return;
    }
    setBusy(true);
    try {
      const created = await dataAdapter.create('questionnaires', {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        status: 'draft',
        currentVersion: 0,
        createdBy: user?.id ?? 'admin',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Partial<Questionnaire>);
      await reload();
      setSelectedId(created.id);
      setCreateOpen(false);
      push('Questionnaire created as a draft.', 'success');
    } catch (createError) {
      setFormError(errorMessage(createError));
    } finally {
      setBusy(false);
    }
  };

  const openQuestion = (question?: Question) => {
    if (!selected) return;
    if (question) {
      setEditingQuestion(question);
      setQuestionForm({ ...question, options: question.options.map((option) => ({ ...option })) });
    } else {
      setEditingQuestion(null);
      setQuestionForm(blankQuestion(selected.id, data.domains[0]?.id ?? 'dom_se', questions.length + 1));
    }
    setFormError(null);
    setQuestionOpen(true);
  };

  const saveQuestion = async () => {
    if (!questionForm) return;
    setFormError(null);
    if (!questionForm.prompt.trim()) {
      setFormError('The question prompt is required.');
      return;
    }
    if (questionForm.options.length < 2 || questionForm.options.some((option) => !option.label.trim())) {
      setFormError('Provide at least two answer options with labels.');
      return;
    }
    if (questionForm.type === 'multiple' && questionForm.maxSelections < 1) {
      setFormError('Multiple-choice questions need a selection limit of at least one.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...questionForm,
        id: editingQuestion?.id,
        prompt: questionForm.prompt.trim(),
        weight: Number(questionForm.weight) || 1,
        maxSelections: questionForm.type === 'multiple' ? Number(questionForm.maxSelections) : 1,
        options: questionForm.options.map((option, index) => ({
          ...option,
          id: option.id || `${editingQuestion?.id ?? `q_${Date.now()}`}_o${index + 1}`,
          label: option.label.trim(),
          score: Number(option.score),
          order: index + 1,
        })),
      };
      if (editingQuestion) await dataAdapter.update('questions', editingQuestion.id, payload as Partial<Question>);
      else await dataAdapter.create('questions', payload as Partial<Question>);
      await reload();
      push('Question saved.', 'success');
      setQuestionOpen(false);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const moveQuestion = async (question: Question, direction: -1 | 1) => {
    const target = questions[questions.indexOf(question) + direction];
    if (!target) return;
    setBusy(true);
    try {
      await dataAdapter.update('questions', question.id, { order: target.order });
      await dataAdapter.update('questions', target.id, { order: question.order });
      await reload();
    } catch (moveError) {
      push(errorMessage(moveError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleQuestion = async (question: Question, enabled: boolean) => {
    try {
      await dataAdapter.update('questions', question.id, { enabled });
      await reload();
    } catch (toggleError) {
      push(errorMessage(toggleError), 'error');
    }
  };

  const removeQuestion = async () => {
    if (!removingQuestion) return;
    setBusy(true);
    try {
      await dataAdapter.remove('questions', removingQuestion.id);
      await reload();
      push('Question removed.', 'success');
      setRemovingQuestion(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const transition = async (status: QuestionStatus, notes?: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      await dataAdapter.runAction('questionnaire.transition', { questionnaireId: selected.id, status, notes });
      await reload();
      push(`Questionnaire moved to ${status.replace('_', ' ')}.`, 'success');
    } catch (transitionError) {
      push(errorMessage(transitionError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const result = await dataAdapter.runAction<{ version: number }>('questionnaire.publish', {
        questionnaireId: selected.id,
        changeNote: changeNote.trim() || 'Published from the administrator builder.',
      });
      await reload();
      push(`Version ${result.version} published. Existing results remain linked to their original versions.`, 'success');
      setPublishOpen(false);
      setChangeNote('');
    } catch (publishError) {
      push(errorMessage(publishError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveDetails = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await dataAdapter.update('questionnaires', selected.id, {
        title: detailsForm.title,
        description: detailsForm.description,
        updatedAt: new Date().toISOString(),
      });
      await reload();
      push('Questionnaire details updated.', 'success');
      setDetailsOpen(false);
    } catch (detailsError) {
      push(errorMessage(detailsError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const workflowIndex = selected ? workflow.findIndex((entry) => entry.status === selected.status) : -1;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment management"
        title="Questionnaires & validation workflow"
        description="Draft, review, approve and publish immutable assessment versions. Published versions can never be edited; results stay linked to the exact version used."
        actions={<Button icon={Plus} onClick={openCreate}>New questionnaire</Button>}
      />

      <div className="grid gap-4 lg:grid-cols-[0.9fr_2fr]">
        <Card className="h-fit">
          <CardHeader title="Questionnaires" description={`${data.questionnaires.length} record(s)`} />
          <div className="divide-y divide-line">
            {data.questionnaires.length === 0 ? (
              <div className="p-4">
                <EmptyState icon={ClipboardCheck} title="No questionnaires" description="Create your first questionnaire to begin the validation workflow." action={<Button size="sm" onClick={openCreate}>Create</Button>} />
              </div>
            ) : (
              data.questionnaires.map((questionnaire) => (
                <button
                  key={questionnaire.id}
                  type="button"
                  onClick={() => setSelectedId(questionnaire.id)}
                  className={`w-full px-4 py-3 text-left transition hover:bg-canvas-soft/60 ${selectedId === questionnaire.id ? 'bg-brand-50/60' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{questionnaire.title}</span>
                    <Badge tone={questionnaire.status === 'published' ? 'success' : questionnaire.status === 'approved' ? 'brand' : questionnaire.status === 'archived' ? 'neutral' : 'warning'}>
                      {questionnaire.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-subtle">
                    v{questionnaire.currentVersion || '—'} · {data.questions.filter((question) => question.questionnaireId === questionnaire.id).length} questions
                  </p>
                </button>
              ))
            )}
          </div>
        </Card>

        {!selected ? (
          <Card className="p-5">
            <EmptyState icon={ClipboardCheck} title="Select a questionnaire" description="Choose a questionnaire to manage its questions, validation workflow and published versions." />
          </Card>
        ) : (
          <div className="space-y-4">
            <Card>
              <CardHeader
                title={selected.title}
                description={selected.description}
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Pencil}
                    onClick={() => {
                      setDetailsForm({ title: selected.title, description: selected.description });
                      setDetailsOpen(true);
                    }}
                  >
                    Edit details
                  </Button>
                }
              />
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {workflow.slice(0, 5).map((step, index) => (
                    <span key={step.status} className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${index <= workflowIndex ? 'bg-strong text-white' : 'bg-canvas-soft text-ink-subtle'}`}>
                        {step.label}
                      </span>
                      {index < 4 ? <span className="text-white/70">→</span> : null}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {selected.status === 'published' ? (
                    <Button size="sm" variant="secondary" icon={Archive} loading={busy} onClick={() => void transition('archived', 'Archived by administrator.')}>
                      Archive version
                    </Button>
                  ) : selected.status === 'archived' ? (
                    <Button size="sm" variant="secondary" loading={busy} onClick={() => void transition('draft', 'Returned to draft for a new revision.')}>
                      Start new revision
                    </Button>
                  ) : (
                    <>
                      {workflow[workflowIndex]?.next ? (
                        <Button size="sm" icon={Send} loading={busy} onClick={() => void transition(workflow[workflowIndex].next!, 'Advanced by administrator.')}>
                          Move to {workflow[workflowIndex].next!.replace('_', ' ')}
                        </Button>
                      ) : null}
                      {selected.status === 'approved' ? (
                        <Button size="sm" variant="teal" icon={Lock} onClick={() => setPublishOpen(true)}>Publish version</Button>
                      ) : null}
                      <Button size="sm" variant="secondary" icon={Eye} onClick={() => setPreviewOpen(true)}>Preview</Button>
                    </>
                  )}
                  {selected.status === 'published' ? (
                    <Button size="sm" variant="secondary" icon={Eye} onClick={() => setPreviewOpen(true)}>Preview</Button>
                  ) : null}
                </div>
                <p className="text-[11px] leading-relaxed text-ink-subtle">
                  Publish is only enabled after approval. Publishing freezes the current question set as version {selected.currentVersion + 1} and archives
                  the previous published version. Students’ existing results remain linked to the version they used.
                </p>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Questions"
                description={`${questions.length} question(s) · ${questions.filter((question) => question.enabled).length} enabled`}
                action={<Button size="sm" icon={Plus} onClick={() => openQuestion()} disabled={selected.status === 'published' || selected.status === 'archived'}>Add question</Button>}
              />
              {selected.status === 'published' || selected.status === 'archived' ? (
                <div className="border-b border-line px-4 py-2">
                  <Alert tone="warning">This version set is read-only. Start a new revision or preserve it for historical reproducibility.</Alert>
                </div>
              ) : null}
              <div className="divide-y divide-line">
                {questions.length === 0 ? (
                  <div className="p-4">
                    <EmptyState icon={ClipboardCheck} title="No questions yet" description="Add questions and assign each one to a competency domain with a weight." action={<Button size="sm" onClick={() => openQuestion()} disabled={selected.status === 'published'}>Add question</Button>} />
                  </div>
                ) : (
                  questions.map((question) => (
                    <div key={question.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                      <div className="mt-0.5 flex flex-col gap-0.5">
                        <Button size="sm" variant="ghost" icon={ChevronUp} onClick={() => void moveQuestion(question, -1)} aria-label="Move question up" />
                        <Button size="sm" variant="ghost" icon={ChevronDown} onClick={() => void moveQuestion(question, 1)} aria-label="Move question down" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="brand">{data.domains.find((domain) => domain.id === question.domainId)?.name}</Badge>
                          <Badge tone="neutral">{question.type}</Badge>
                          <span className="text-[11px] text-ink-subtle">weight {question.weight}</span>
                          {question.type === 'multiple' ? <span className="text-[11px] text-ink-subtle">max {question.maxSelections}</span> : null}
                        </div>
                        <p className="mt-1 text-xs font-medium text-ink">{question.order}. {question.prompt}</p>
                        <p className="mt-0.5 text-[11px] text-ink-subtle">
                          {question.options.length} options · scores {question.options.map((option) => option.score).join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Toggle label={`Enable question ${question.order}`} checked={question.enabled} onChange={(value) => void toggleQuestion(question, value)} disabled={selected.status === 'published' || selected.status === 'archived'} />
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openQuestion(question)} disabled={selected.status === 'published' || selected.status === 'archived'} aria-label="Edit question" />
                        <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemovingQuestion(question)} disabled={selected.status === 'published' || selected.status === 'archived'} aria-label="Delete question" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title="Version history" description="Published versions are immutable snapshots." />
              <div className="divide-y divide-line">
                {versions.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-ink-subtle">No versions published yet.</p>
                ) : (
                  versions.map((version) => (
                    <div key={version.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">Version {version.version}</span>
                        <div className="flex items-center gap-2">
                          <Badge tone={version.status === 'published' ? 'success' : version.status === 'archived' ? 'neutral' : 'warning'}>{version.status}</Badge>
                          <span className="text-[11px] text-ink-subtle">{version.publishedAt ? formatDate(version.publishedAt) : formatDate(version.createdAt)}</span>
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">{version.changeNote}</p>
                      <p className="text-[10px] text-ink-subtle">{version.content.questions.length} questions frozen · {version.validatedBy ? 'validated' : 'no validation record'}</p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New questionnaire" description="Starts as a draft; it cannot reach students until it is approved and published." footer={<><Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void createQuestionnaire()}>Create draft</Button></>}>
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Field label="Title" required><Input value={createForm.title} onChange={(event) => setCreateForm((current) => ({ ...current, title: event.target.value }))} /></Field>
          <Field label="Description" required><Textarea rows={3} value={createForm.description} onChange={(event) => setCreateForm((current) => ({ ...current, description: event.target.value }))} /></Field>
        </div>
      </Modal>

      <Modal
        open={questionOpen}
        onClose={() => setQuestionOpen(false)}
        title={editingQuestion ? `Edit question ${editingQuestion.order}` : 'Add question'}
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setQuestionOpen(false)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void saveQuestion()}>Save question</Button></>}
      >
        {questionForm ? (
          <div className="space-y-4">
            {formError ? <Alert tone="danger">{formError}</Alert> : null}
            <Field label="Prompt" required><Textarea rows={2} value={questionForm.prompt} onChange={(event) => setQuestionForm((current) => current ? { ...current, prompt: event.target.value } : current)} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Competency domain" required>
                <Select value={questionForm.domainId} onChange={(event) => setQuestionForm((current) => current ? { ...current, domainId: event.target.value } : current)}>
                  {data.domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.name}</option>)}
                </Select>
              </Field>
              <Field label="Question type" required>
                <Select value={questionForm.type} onChange={(event) => setQuestionForm((current) => current ? { ...current, type: event.target.value as QuestionType } : current)}>
                  <option value="single">Single choice</option>
                  <option value="multiple">Multiple choice</option>
                  <option value="rating">Rating scale</option>
                </Select>
              </Field>
              <Field label="Weight" hint="relative importance">
                <Input type="number" step="0.1" min={0.1} value={questionForm.weight} onChange={(event) => setQuestionForm((current) => current ? { ...current, weight: Number(event.target.value) } : current)} />
              </Field>
            </div>
            {questionForm.type === 'multiple' ? (
              <Field label="Maximum selections" required>
                <Input type="number" min={1} value={questionForm.maxSelections} onChange={(event) => setQuestionForm((current) => current ? { ...current, maxSelections: Number(event.target.value) } : current)} />
              </Field>
            ) : null}
            <Field label="Hint" hint="optional guidance for students">
              <Input value={questionForm.hint ?? ''} onChange={(event) => setQuestionForm((current) => current ? { ...current, hint: event.target.value } : current)} />
            </Field>
            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink-soft">Answer options & scores</p>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={() =>
                    setQuestionForm((current) =>
                      current
                        ? {
                            ...current,
                            options: [
                              ...current.options,
                              { id: '', questionId: '', label: '', score: 0, order: current.options.length + 1 },
                            ],
                          }
                        : current,
                    )
                  }
                >
                  Add option
                </Button>
              </div>
              <div className="mt-2 space-y-2">
                {questionForm.options.map((option, index) => (
                  <div key={option.id || index} className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input value={option.label} placeholder={`Option ${index + 1}`} onChange={(event) => setQuestionForm((current) => current ? { ...current, options: current.options.map((entry, entryIndex) => entryIndex === index ? { ...entry, label: event.target.value } : entry) } : current)} />
                    </div>
                    <div className="w-24">
                      <Select value={option.score} onChange={(event) => setQuestionForm((current) => current ? { ...current, options: current.options.map((entry, entryIndex) => entryIndex === index ? { ...entry, score: Number(event.target.value) } : entry) } : current)}>
                        {optionScores.map((score) => <option key={score} value={score}>{score}</option>)}
                      </Select>
                    </div>
                    <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600" disabled={questionForm.options.length <= 2} onClick={() => setQuestionForm((current) => current ? { ...current, options: current.options.filter((_, entryIndex) => entryIndex !== index) } : current)} aria-label="Remove option" />
                  </div>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-ink-subtle">Scores 0–4 map answer quality to the level scale. The maximum option score normalises each question.</p>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={`Preview — ${selected?.title ?? ''}`} description={`${questions.filter((question) => question.enabled).length} enabled question(s), ordered as students see them.`} size="lg" footer={<Button variant="secondary" onClick={() => setPreviewOpen(false)}>Close preview</Button>}>
        <div className="space-y-4">
          {questions.filter((question) => question.enabled).map((question, index) => (
            <div key={question.id} className="rounded-lg border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink">{index + 1}. {question.prompt}</p>
                <Badge tone="neutral">{data.domains.find((domain) => domain.id === question.domainId)?.name}</Badge>
              </div>
              <div className="mt-2 space-y-1">
                {question.options.sort((a, b) => a.order - b.order).map((option) => (
                  <p key={option.id} className="flex items-center justify-between rounded bg-canvas-soft/60 px-2 py-1 text-[11px] text-ink-muted">
                    <span>{option.label}</span>
                    <span className="font-semibold text-ink-subtle">{option.score}</span>
                  </p>
                ))}
              </div>
            </div>
          ))}
          {questions.filter((question) => question.enabled).length === 0 ? <p className="text-xs text-ink-subtle">No enabled questions to preview.</p> : null}
        </div>
      </Modal>

      <Modal open={publishOpen} onClose={() => setPublishOpen(false)} title="Publish questionnaire version" size="sm" footer={<><Button variant="secondary" onClick={() => setPublishOpen(false)} disabled={busy}>Cancel</Button><Button variant="teal" icon={Lock} loading={busy} onClick={() => void publish()}>Publish snapshot</Button></>}>
        <div className="space-y-3">
          <Alert tone="warning">
            Publishing freezes the current questions as version {(selected?.currentVersion ?? 0) + 1}. The version becomes immutable and the
            previous published version is archived. Existing student results keep their original version.
          </Alert>
          <Field label="Change note" required hint="recorded in version history">
            <Textarea rows={3} value={changeNote} onChange={(event) => setChangeNote(event.target.value)} placeholder="Balanced two new questions on cloud cost awareness; corrected a double-negative prompt." />
          </Field>
        </div>
      </Modal>

      <Modal open={detailsOpen} onClose={() => setDetailsOpen(false)} title="Edit questionnaire details" footer={<><Button variant="secondary" onClick={() => setDetailsOpen(false)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void saveDetails()}>Save details</Button></>}>
        <div className="space-y-4">
          <Field label="Title" required><Input value={detailsForm.title} onChange={(event) => setDetailsForm((current) => ({ ...current, title: event.target.value }))} /></Field>
          <Field label="Description" required><Textarea rows={3} value={detailsForm.description} onChange={(event) => setDetailsForm((current) => ({ ...current, description: event.target.value }))} /></Field>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(removingQuestion)} title="Delete this question?" message="It will be removed from the current draft. Published versions keep their frozen copy." confirmLabel="Delete question" danger loading={busy} onConfirm={() => void removeQuestion()} onCancel={() => setRemovingQuestion(null)} />

      <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
        <FileCheck2 className="h-3.5 w-3.5" />
        {data.versions.filter((version) => version.status === 'published').length} published version(s) across all questionnaires.
      </p>
    </div>
  );
}
