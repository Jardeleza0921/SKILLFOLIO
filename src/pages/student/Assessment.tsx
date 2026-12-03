import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Info,
  ListChecks,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { Question, Questionnaire, QuestionnaireVersion } from '../../types';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  ProgressBar,
  Spinner,
  Tabs,
} from '../../components/ui';
import { ASSESSMENT_LEVEL_RULES, PROFICIENCY_LEVELS } from '../../shared/constants';
import { formatDate, percent } from '../../lib/utils';

type Phase = 'overview' | 'take' | 'review';

export default function StudentAssessment() {
  const { data, refresh, latestResult } = useWorkspace();
  const { push } = useToast();
  const [bundle, setBundle] = useState<{ questionnaire: Questionnaire; version: QuestionnaireVersion; questions: Question[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<Phase>('overview');
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [index, setIndex] = useState(0);
  const [assessmentType, setAssessmentType] = useState<'pre' | 'post'>('pre');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [questionnaires, versions, questions] = await Promise.all([
          dataAdapter.list('questionnaires'),
          dataAdapter.list('questionnaireVersions'),
          dataAdapter.list('questions'),
        ]);
        const questionnaire = questionnaires.find((entry) => entry.status === 'published') ?? questionnaires[0];
        if (!questionnaire) return;
        const published = versions
          .filter((entry) => entry.questionnaireId === questionnaire.id && entry.status === 'published')
          .sort((a, b) => b.version - a.version)[0];
        const questionList = published?.content?.questions?.length
          ? published.content.questions
          : questions.filter((entry) => entry.questionnaireId === questionnaire.id);
        if (active && published) setBundle({ questionnaire, version: published, questions: questionList });
      } catch (loadError) {
        if (active) setError(errorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeQuestions = useMemo(() => (bundle?.questions ?? []).filter((question) => question.enabled), [bundle]);
  const answeredCount = activeQuestions.filter((question) => (answers[question.id]?.length ?? 0) > 0).length;
  const attempts = data?.attempts ?? [];
  const results = data?.results ?? [];
  const history = attempts
    .map((attempt) => ({ attempt, result: results.find((result) => result.attemptId === attempt.id) }))
    .sort((a, b) => ((a.attempt.submittedAt ?? a.attempt.startedAt) < (b.attempt.submittedAt ?? b.attempt.startedAt) ? 1 : -1));
  const showingResult = selectedResultId
    ? results.find((result) => result.id === selectedResultId) ?? latestResult
    : latestResult;

  const start = (type: 'pre' | 'post') => {
    setAnswers({});
    setIndex(0);
    setError(null);
    setAssessmentType(type);
    setPhase('take');
  };

  const selectOption = (question: Question, optionId: string) => {
    setAnswers((current) => {
      const existing = current[question.id] ?? [];
      if (question.type === 'multiple') {
        if (existing.includes(optionId)) {
          return { ...current, [question.id]: existing.filter((id) => id !== optionId) };
        }
        const next = [...existing, optionId].slice(0, Math.max(1, question.maxSelections));
        return { ...current, [question.id]: next };
      }
      return { ...current, [question.id]: [optionId] };
    });
  };

  const openReview = () => {
    const unanswered = activeQuestions.filter((question) => (answers[question.id]?.length ?? 0) === 0);
    if (unanswered.length > 0) {
      setError(`${unanswered.length} question(s) still unanswered. Answer them before reviewing and submitting.`);
      const firstIndex = activeQuestions.findIndex((question) => question.id === unanswered[0].id);
      setIndex(Math.max(0, firstIndex));
      return;
    }
    setError(null);
    setPhase('review');
  };

  const submit = async () => {
    if (!bundle) return;
    setSubmitting(true);
    setError(null);
    try {
      const unanswered = activeQuestions.filter((question) => (answers[question.id]?.length ?? 0) === 0);
      if (unanswered.length > 0) throw new Error(`${unanswered.length} question(s) are unanswered.`);
      await dataAdapter.runAction('assessment.submit', {
        questionnaireId: bundle.questionnaire.id,
        versionId: bundle.version.id,
        answers,
        assessmentType,
      });
      await refresh();
      setConfirmOpen(false);
      setPhase('overview');
      setSelectedResultId(null);
      setAnswers({});
      push('Assessment submitted and scored. Your competency profile has been updated.', 'success');
    } catch (submitError) {
      setError(errorMessage(submitError));
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading the competency assessment" />;

  if (!bundle) {
    return (
      <div className="space-y-6">
        <PageHeader title="IT competency assessment" description="Assessment questionnaires are managed by your institution." />
        <Card className="p-6">
          <EmptyState
            icon={ClipboardCheck}
            title="No published assessment is available"
            description="An administrator must approve and publish a questionnaire version before students can take the diagnostic."
            action={<Link to="/app/support"><Button size="sm" variant="secondary">Contact support</Button></Link>}
          />
        </Card>
      </div>
    );
  }

  if (phase === 'take') {
    const question = activeQuestions[index];
    const selected = answers[question.id] ?? [];
    const progress = percent(index + 1, activeQuestions.length);
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => setPhase('overview')}>Save & exit</Button>
          <div className="text-xs font-medium text-navy-500">
            {answeredCount} of {activeQuestions.length} answered
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-navy-500">
            <span>Question {index + 1} of {activeQuestions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <ProgressBar value={progress} className="mt-1.5" />
        </div>

        {error ? <Alert tone="danger">{error}</Alert> : null}

        {question ? (
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{data?.domains.find((domain) => domain.id === question.domainId)?.name ?? 'Domain'}</Badge>
              <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-medium text-navy-500">
                {question.type === 'multiple' ? `Select up to ${question.maxSelections}` : 'Select one'}
              </span>
              <span className="text-[11px] text-navy-400">Weight {question.weight}</span>
            </div>
            <h2 className="mt-4 font-display text-xl font-semibold leading-snug text-navy-900">{question.prompt}</h2>
            {question.hint ? <p className="mt-1.5 text-xs text-navy-400">{question.hint}</p> : null}

            <div className="mt-5 space-y-2" role={question.type === 'multiple' ? 'group' : 'radiogroup'} aria-label={question.prompt}>
              {question.options
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((option) => {
                  const checked = selected.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role={question.type === 'multiple' ? 'checkbox' : 'radio'}
                      aria-checked={checked}
                      onClick={() => selectOption(question, option.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                        checked ? 'border-brand-500 bg-brand-50/70 text-navy-900' : 'border-navy-100 bg-white text-navy-600 hover:border-brand-200 hover:bg-brand-50/30'
                      }`}
                    >
                      <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border ${question.type === 'multiple' ? 'rounded' : 'rounded-full'} ${checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-navy-300 bg-white'}`}>
                        {checked ? <CheckCircle2 className="h-3 w-3" /> : null}
                      </span>
                      {option.label}
                    </button>
                  );
                })}
            </div>
          </Card>
        ) : null}

        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" icon={ArrowLeft} disabled={index === 0} onClick={() => setIndex((current) => Math.max(0, current - 1))}>
            Previous
          </Button>
          {index === activeQuestions.length - 1 ? (
            <Button variant="teal" icon={ListChecks} onClick={openReview}>Review answers</Button>
          ) : (
            <Button icon={ArrowRight} onClick={() => setIndex((current) => Math.min(activeQuestions.length - 1, current + 1))}>
              Next question
            </Button>
          )}
        </div>
        <p className="text-center text-[11px] text-navy-400">
          Answers stay in this page until submitted. Unanswered questions block submission.
        </p>
      </div>
    );
  }

  if (phase === 'review') {
    const unanswered = activeQuestions.filter((question) => (answers[question.id]?.length ?? 0) === 0);
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => setPhase('take')}>Back to questions</Button>
          <Badge tone={unanswered.length === 0 ? 'success' : 'warning'}>{unanswered.length === 0 ? 'All answered' : `${unanswered.length} unanswered`}</Badge>
        </div>
        <PageHeader title="Review your answers" description="Check each response. You can jump back to change anything before submitting." />
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <div className="space-y-3">
          {activeQuestions.map((question, questionIndex) => {
            const selected = answers[question.id] ?? [];
            return (
              <Card key={question.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">
                      {questionIndex + 1}. {data?.domains.find((domain) => domain.id === question.domainId)?.name}
                    </p>
                    <p className="mt-1 text-sm font-medium text-navy-800">{question.prompt}</p>
                    <p className={`mt-2 text-xs ${selected.length ? 'text-navy-600' : 'font-semibold text-amber-700'}`}>
                      {selected.length
                        ? question.options.filter((option) => selected.includes(option.id)).map((option) => option.label).join(' · ')
                        : 'Not answered'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setIndex(questionIndex);
                      setPhase('take');
                    }}
                  >
                    Change
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
        <Alert tone="info">
          Scoring happens automatically by competency domain. A higher percentage means stronger demonstrated knowledge; it is
          not a judgement of your worth as a student.
        </Alert>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setPhase('take')}>Keep editing</Button>
          <Button variant="teal" icon={ShieldCheck} disabled={unanswered.length > 0} onClick={() => setConfirmOpen(true)}>
            Submit assessment
          </Button>
        </div>

        <ConfirmDialog
          open={confirmOpen}
          title={`Submit as a ${assessmentType}-assessment?`}
          message={`This creates a permanent attempt linked to questionnaire version ${bundle.version.version}. Your results and competency evidence will update immediately.`}
          confirmLabel="Submit and score"
          loading={submitting}
          onConfirm={() => void submit()}
          onCancel={() => setConfirmOpen(false)}
        />
      </div>
    );
  }

  const domainById = new Map((data?.domains ?? []).map((domain) => [domain.id, domain]));
  const weakestDomains = showingResult
    ? [...showingResult.domainScores].sort((a, b) => a.percentage - b.percentage).slice(0, 3)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="IT competency assessment"
        title="Measure what you can demonstrate"
        description={`${bundle.questionnaire.title} · version ${bundle.version.version} · ${activeQuestions.length} questions across ${data?.domains.length ?? 10} domains.`}
        actions={
          <Button icon={ClipboardCheck} onClick={() => start(attempts.length ? 'post' : 'pre')}>
            {attempts.length ? 'Take a post-assessment' : 'Start pre-assessment'}
          </Button>
        }
      />

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Assessment results"
            description={showingResult ? `Scored ${formatDate(showingResult.createdAt)} · ${showingResult.breakdown.version}` : 'No result yet'}
            action={
              showingResult ? (
                <Badge tone={showingResult.overallScore >= 65 ? 'success' : showingResult.overallScore >= 45 ? 'warning' : 'danger'}>
                  {showingResult.overallScore}% overall
                </Badge>
              ) : null
            }
          />
          <div className="p-5">
            {!showingResult ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No assessment taken yet"
                description="Answer the diagnostic to generate a competency profile. Your answers and evidence stay private to your account."
                action={<Button size="sm" onClick={() => start('pre')}>Start pre-assessment</Button>}
              />
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-navy-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">Overall demonstrated level</p>
                      <p className="mt-1 font-display text-lg font-semibold text-navy-900">
                        {PROFICIENCY_LEVELS[showingResult.overallLevel].label}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-3xl font-semibold text-teal-600">{showingResult.overallScore}%</p>
                      <p className="text-[11px] text-navy-400">weighted across domains</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-navy-500">{PROFICIENCY_LEVELS[showingResult.overallLevel].description}</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-navy-50/70 text-[11px] uppercase tracking-wide text-navy-400">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">Domain</th>
                        <th className="px-3 py-2.5 font-semibold">Score</th>
                        <th className="px-3 py-2.5 font-semibold">Level</th>
                        <th className="px-3 py-2.5 font-semibold">Evidence</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-50">
                      {showingResult.domainScores.map((score) => (
                        <tr key={score.domainId}>
                          <td className="px-3 py-2.5">
                            <span className="flex items-center gap-2 text-xs font-medium text-navy-800">
                              <span className="h-2 w-2 rounded-full" style={{ background: domainById.get(score.domainId)?.color ?? '#0c91f0' }} />
                              {domainById.get(score.domainId)?.name ?? score.domainName}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-xs font-semibold text-navy-900">{score.percentage}%</td>
                          <td className="px-3 py-2.5 text-xs text-navy-600">{PROFICIENCY_LEVELS[score.level].short}</td>
                          <td className="px-3 py-2.5 text-xs text-navy-400">{score.questionsAnswered}/{score.questionsTotal} answered</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <details className="rounded-lg border border-navy-100 p-3 text-xs text-navy-600">
                  <summary className="cursor-pointer font-semibold text-navy-800">How this score was calculated</summary>
                  <ul className="mt-2 space-y-1.5">
                    {showingResult.breakdown.steps.map((step) => (
                      <li key={step.label}><span className="font-semibold text-navy-700">{step.label}:</span> {step.detail}</li>
                    ))}
                  </ul>
                  <p className="mt-2 rounded bg-navy-50 px-2.5 py-2 leading-relaxed text-navy-500">{ASSESSMENT_LEVEL_RULES}</p>
                </details>

                <div className="rounded-lg border border-dashed border-navy-200 p-3">
                  <p className="text-xs font-semibold text-navy-800">Recommended next focus</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {weakestDomains.map((score) => (
                      <Badge key={score.domainId} tone="warning">{domainById.get(score.domainId)?.name}</Badge>
                    ))}
                  </div>
                  <Link to="/app/development" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                    Open development plan <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="About this assessment" description="What it measures and what it does not." />
            <div className="space-y-3 p-5 text-xs leading-relaxed text-navy-500">
              <p className="flex items-start gap-2"><Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" /> About 10 minutes. Progress is local until you submit.</p>
              <p className="flex items-start gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" /> Objective scoring by domain; every result shows its formula.</p>
              <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" /> Self-declared skills are kept separate from assessment evidence.</p>
              <p className="flex items-start gap-2"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" /> Practical projects and verified certifications add supporting evidence later.</p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Level scale" />
            <ul className="space-y-2.5 p-5">
              {PROFICIENCY_LEVELS.filter((level) => level.level > 0).map((level) => (
                <li key={level.level} className="text-xs">
                  <p className="font-semibold text-navy-800">{level.label}</p>
                  <p className="mt-0.5 leading-relaxed text-navy-500">{level.description}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader title="Assessment history" description="Every attempt stays linked to the exact questionnaire version used." />
        <div className="p-5">
          {history.length === 0 ? (
            <p className="text-sm text-navy-400">No attempts yet.</p>
          ) : (
            <div className="space-y-2">
              {history.map(({ attempt, result }) => (
                <div key={attempt.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy-100 px-4 py-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={attempt.assessmentType === 'post' ? 'teal' : 'brand'}>{attempt.assessmentType}-assessment</Badge>
                      <Badge tone="neutral">v{attempt.questionnaireVersion}</Badge>
                      <span className="text-xs text-navy-400">{formatDate(attempt.submittedAt ?? attempt.startedAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-navy-500">
                      {result ? `${result.overallScore}% · ${PROFICIENCY_LEVELS[result.overallLevel].short}` : 'No scored result stored'}
                    </p>
                  </div>
                  {result ? (
                    <Button size="sm" variant="ghost" onClick={() => setSelectedResultId(result.id)}>View result</Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Alert tone="info" title="Assessment answers are private">
        Your individual responses are stored so results can be reproduced, but they are never shown on your public portfolio.
        Other students cannot read them, and administrators see verification data rather than your answer sheet unless they are
        reviewing a reported issue.
      </Alert>
    </div>
  );
}
