import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Compass, RefreshCw, Sparkles, Target } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import { matchCareer } from '../../algorithms/careerMatch';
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
import { ComparisonChart } from '../../components/charts';
import { DISCLAIMER, PROFICIENCY_LEVELS } from '../../shared/constants';
import { formatDate } from '../../lib/utils';

export default function StudentCareerValidation() {
  const { data, loading, refresh, preferredCareer, latestValidation, matches, academic } = useWorkspace();
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [tab, setTab] = useState<'alignment' | 'gaps' | 'factors'>('alignment');

  if (loading || !data) return <Spinner label="Loading career validation" />;

  const runValidation = async () => {
    if (!preferredCareer) return;
    setBusy(true);
    try {
      const result = await dataAdapter.runAction<{ score: number; classification: string }>('career.validate', {
        careerId: preferredCareer.id,
      });
      await refresh();
      push(`Validation complete: ${result.classification} (${result.score}%).`, 'success');
    } catch (validateError) {
      push(errorMessage(validateError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const generatePlan = async () => {
    if (!preferredCareer) return;
    setBusy(true);
    try {
      const result = await dataAdapter.runAction<{ activityCount: number }>('development.generate', {
        careerId: preferredCareer.id,
      });
      await refresh();
      push(`Development plan created with ${result.activityCount} activities.`, 'success');
      setPlanOpen(false);
    } catch (planError) {
      push(errorMessage(planError), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!preferredCareer) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Career validation" title="Choose a career to validate" description="Validation compares your whole profile with one career's requirements. You can change your choice at any time." />
        <Card className="p-5">
          <EmptyState
            icon={Compass}
            title="No preferred career selected"
            description="Explore the role profiles and select the direction you want to test against your current evidence."
            action={<Link to="/app/careers"><Button size="sm">Open career explorer</Button></Link>}
          />
        </Card>
      </div>
    );
  }

  const match = matchCareer(preferredCareer, data.requirements, data.competencies, data.domains);
  const domainById = new Map(data.domains.map((domain) => [domain.id, domain]));
  const gaps = data.gaps.filter((gap) => gap.careerId === preferredCareer.id);
  const careerMatches = data.careers
    .map((career) => ({ career, match: matchCareer(career, data.requirements, data.competencies, data.domains) }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 6);

  const tone = latestValidation
    ? latestValidation.score >= 80 ? 'success' : latestValidation.score >= 65 ? 'brand' : latestValidation.score >= 45 ? 'warning' : 'danger'
    : 'neutral';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career choice validation"
        title={`Validating ${preferredCareer.title}`}
        description="Competency alignment carries the greatest weight. Academic performance, projects, certifications and stated interests add context — they do not decide suitability."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} loading={busy} onClick={() => void runValidation()}>
              {latestValidation ? 'Reassess now' : 'Run validation'}
            </Button>
            <Button icon={Sparkles} onClick={() => setPlanOpen(true)}>Generate development plan</Button>
          </>
        }
      />

      {!latestValidation ? (
        <Alert tone="info" title="This career has not been validated with the current evidence">
          Run the validation to produce a reproducible result. It will store a snapshot with the algorithm version and factor
          contributions so you can compare against later attempts.
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
        <Card className="p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">Career suitability indicator</p>
          <div className="mt-2 flex items-end gap-3">
            <span className="font-display text-5xl font-semibold text-navy-900">{latestValidation ? latestValidation.score : match.score}%</span>
            <Badge tone={tone} className="mb-1.5">{latestValidation?.classification ?? match.classification}</Badge>
          </div>
          <ProgressBar value={latestValidation?.score ?? match.score} className="mt-4" />
          <div className="mt-5 space-y-2 text-xs text-navy-500">
            <p className="flex items-center justify-between"><span>Requirements met</span><span className="font-semibold text-navy-800">{match.contributions.filter((entry) => entry.status === 'met').length}/{match.contributions.length}</span></p>
            <p className="flex items-center justify-between"><span>Domains without evidence</span><span className="font-semibold text-amber-700">{match.missingEvidence.length}</span></p>
            <p className="flex items-center justify-between"><span>Open skill gaps</span><span className="font-semibold text-rose-700">{gaps.filter((gap) => gap.gap > 0).length}</span></p>
            <p className="flex items-center justify-between"><span>Academic average</span><span className="font-semibold text-navy-800">{academic.cumulativeAverage ?? '—'}</span></p>
            <p className="flex items-center justify-between"><span>Last validated</span><span className="font-semibold text-navy-800">{latestValidation ? formatDate(latestValidation.createdAt) : 'Not yet'}</span></p>
          </div>
          <div className="mt-5 rounded-lg bg-navy-50 p-3 text-[11px] leading-relaxed text-navy-500">
            <p className="font-semibold text-navy-700">You keep the final choice</p>
            <p className="mt-1">{DISCLAIMER}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/app/careers"><Button size="sm" variant="secondary">Compare another career</Button></Link>
            <Link to="/app/development"><Button size="sm" variant="ghost" icon={ArrowRight}>Open plan</Button></Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Why this result"
            description={latestValidation ? `Algorithm ${latestValidation.algorithmVersion}` : 'Preview using your current evidence'}
          />
          <div className="p-5">
            <Tabs<'alignment' | 'gaps' | 'factors'>
              active={tab}
              onChange={setTab}
              tabs={[
                { key: 'alignment', label: 'Alignment' },
                { key: 'gaps', label: 'Gaps', count: gaps.filter((gap) => gap.gap > 0).length },
                { key: 'factors', label: 'Factors' },
              ]}
            />
            <div className="mt-4">
              {tab === 'alignment' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] uppercase tracking-wide text-navy-400">
                      <tr>
                        <th className="py-2 pr-2 font-semibold">Domain</th>
                        <th className="py-2 pr-2 font-semibold">Weight</th>
                        <th className="py-2 pr-2 font-semibold">Your level</th>
                        <th className="py-2 pr-2 font-semibold">Required</th>
                        <th className="py-2 pr-2 font-semibold">Contribution</th>
                        <th className="py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-50">
                      {match.contributions.map((contribution) => (
                        <tr key={contribution.domainId}>
                          <td className="py-2 pr-2 font-medium text-navy-800">{contribution.domainName}</td>
                          <td className="py-2 pr-2 text-navy-500">{Math.round(contribution.weight * 100)}%</td>
                          <td className="py-2 pr-2 text-navy-600">{contribution.studentLevel > 0 ? PROFICIENCY_LEVELS[contribution.studentLevel].short : 'None'}</td>
                          <td className="py-2 pr-2 text-navy-500">{PROFICIENCY_LEVELS[contribution.requiredLevel].short}</td>
                          <td className="py-2 pr-2 text-navy-600">{(contribution.attainedRatio * 100).toFixed(0)}%</td>
                          <td className="py-2">
                            <Badge tone={contribution.status === 'met' ? 'success' : contribution.status === 'partial' ? 'warning' : 'danger'}>
                              {contribution.status === 'met' ? 'Met' : contribution.status === 'partial' ? 'Partial' : 'No evidence'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : tab === 'factors' ? (
                <div className="space-y-3">
                  {(latestValidation?.factors ?? []).length === 0 ? (
                    <p className="text-xs text-navy-400">Run the validation to store factor contributions.</p>
                  ) : (
                    latestValidation!.factors.map((factor) => (
                      <div key={factor.key} className="rounded-lg border border-navy-100 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-navy-900">{factor.label}</span>
                          <div className="flex items-center gap-2 text-[11px] text-navy-500">
                            <span>weight {Math.round(factor.weight * 100)}%</span>
                            <span>score {factor.score}%</span>
                            <Badge tone={factor.status === 'strength' ? 'success' : factor.status === 'gap' ? 'danger' : 'neutral'}>{factor.status}</Badge>
                          </div>
                        </div>
                        <ProgressBar value={factor.score} tone={factor.status === 'strength' ? 'teal' : factor.status === 'gap' ? 'rose' : 'brand'} className="mt-2 h-1.5" />
                        <p className="mt-1.5 text-[11px] leading-relaxed text-navy-500">{factor.detail}</p>
                      </div>
                    ))
                  )}
                </div>
              ) : null}
              {tab === 'gaps' ? (
                gaps.filter((gap) => gap.gap > 0).length === 0 ? (
                  <p className="text-xs text-navy-400">
                    {latestValidation ? 'No open gaps recorded for this career.' : 'Run the validation to calculate gaps.'}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {gaps.filter((gap) => gap.gap > 0).sort((a, b) => b.gap - a.gap).map((gap) => (
                      <li key={gap.id} className="flex items-center justify-between gap-2 rounded-lg border border-navy-100 px-3 py-2 text-xs">
                        <div>
                          <p className="font-semibold text-navy-800">{domainById.get(gap.domainId)?.name}</p>
                          <p className="text-[11px] text-navy-400">Level {gap.currentLevel} → requires {gap.requiredLevel}</p>
                        </div>
                        <Badge tone={gap.priority === 'high' ? 'danger' : gap.priority === 'medium' ? 'warning' : 'neutral'}>{gap.priority}</Badge>
                      </li>
                    ))}
                  </ul>
                )
              ) : null}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Skill gaps for this career" description="Priority = size of the gap × requirement weight." />
          <div className="p-5">
            {gaps.length === 0 && latestValidation ? (
              <div className="flex items-start gap-3 rounded-lg bg-teal-50 p-3 text-sm text-teal-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <p>No open gaps recorded. You still benefit from stretch activities and repeated evidence.</p>
              </div>
            ) : gaps.length === 0 ? (
              <p className="text-xs text-navy-400">Run the validation to calculate gaps for this career.</p>
            ) : (
              <ul className="space-y-2">
                {[...gaps]
                  .filter((gap) => gap.gap > 0)
                  .sort((a, b) => (a.priority === b.priority ? b.gap - a.gap : a.priority === 'high' ? -1 : 1))
                  .map((gap) => (
                    <li key={gap.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-100 px-3 py-2">
                      <div>
                        <p className="text-xs font-semibold text-navy-800">{domainById.get(gap.domainId)?.name}</p>
                        <p className="text-[11px] text-navy-400">Level {gap.currentLevel} → requires {gap.requiredLevel}</p>
                      </div>
                      <Badge tone={gap.priority === 'high' ? 'danger' : gap.priority === 'medium' ? 'warning' : 'neutral'}>{gap.priority} priority</Badge>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="How this career compares" description="Your evidenced alignment across the six closest roles." />
          <div className="px-3 pb-4 pt-2">
            <ComparisonChart data={careerMatches.map(({ career, match: careerMatch }) => ({ name: career.title, score: careerMatch.score }))} />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Recommended next steps" description="Ordered from the strongest gap to the smallest." />
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {gaps.filter((gap) => gap.gap > 0).length === 0 ? (
            <p className="text-sm text-navy-500 sm:col-span-2 lg:col-span-3">
              No targeted gaps yet. Generate the development plan to receive stretch activities based on your weakest evidenced
              domains, or add project evidence to strengthen what you already have.
            </p>
          ) : (
            gaps
              .filter((gap) => gap.gap > 0)
              .slice(0, 6)
              .map((gap) => (
                <div key={gap.id} className="rounded-lg border border-navy-100 p-3">
                  <p className="text-xs font-semibold text-navy-900">{domainById.get(gap.domainId)?.name}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-navy-500">
                    Build evidence from level {gap.currentLevel} to {gap.requiredLevel} with a {gap.priority}-priority activity,
                    then reassess this domain.
                  </p>
                  <Link to="/app/development" className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline">
                    Open plan <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={planOpen}
        title="Generate a development plan?"
        message={
          preferredCareer
            ? `This replaces the active plan with activities focused on your current gaps for ${preferredCareer.title}. Completed activities stay in your history. Progress is only credited when evidence and a check or post-assessment demonstrate improvement.`
            : ''
        }
        confirmLabel="Generate plan"
        loading={busy}
        onConfirm={() => void generatePlan()}
        onCancel={() => setPlanOpen(false)}
      />

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          A low alignment result is information, not a ban. You can keep this career, follow the plan, add evidence, and reassess
          whenever you like. Speak with your adviser before making a final decision.
        </p>
      </div>
    </div>
  );
}
