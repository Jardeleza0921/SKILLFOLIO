import { useMemo, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Compass, Search, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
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
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  SearchInput,
  Spinner,
} from '../../components/ui';
import { PROFICIENCY_LEVELS } from '../../shared/constants';

export default function StudentCareerExplorer() {
  const { data, loading, refresh, preferredCareer, matches } = useWorkspace();
  const { push } = useToast();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const careers = useMemo(() => {
    if (!data) return [];
    return data.careers
      .filter((career) => career.isActive)
      .filter((career) =>
        search
          ? `${career.title} ${career.description} ${career.technologies.join(' ')}`.toLowerCase().includes(search.toLowerCase())
          : true,
      )
      .sort((a, b) => {
        const left = matches.find((match) => match.career.id === a.id)?.score ?? -1;
        const right = matches.find((match) => match.career.id === b.id)?.score ?? -1;
        return right - left;
      });
  }, [data, search, matches]);

  if (loading || !data) return <Spinner label="Loading the career knowledge base" />;

  const selected = data.careers.find((career) => career.id === selectedId) ?? null;
  const requirements = selected ? data.requirements.filter((requirement) => requirement.careerId === selected.id) : [];
  const selectedMatch = selected
    ? matchCareer(selected, data.requirements, data.competencies, data.domains)
    : null;
  const selectedScore = selected ? matches.find((match) => match.career.id === selected.id)?.score : undefined;

  const chooseCareer = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await dataAdapter.runAction('career.select', { careerId: selected.id });
      await refresh();
      push(`${selected.title} is now your preferred career. This is always your choice.`, 'success');
    } catch (chooseError) {
      push(errorMessage(chooseError), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career explorer"
        title="Explore IT career paths"
        description="Every role lists the competencies it requires, at what level. Alignment uses your evidenced competency profile — not just your favourite subject."
        actions={
          <div className="flex gap-2">
            <Link to="/app/career-validation"><Button variant="secondary" icon={Target}>Validate a career</Button></Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search roles or technologies" className="w-full sm:w-72" />
        {preferredCareer ? (
          <Badge tone="teal" className="ml-auto">Preferred: {preferredCareer.title}</Badge>
        ) : (
          <span className="ml-auto text-xs text-navy-400">No preferred career selected yet</span>
        )}
      </div>

      {careers.length === 0 ? (
        <Card className="p-5">
          <EmptyState icon={Search} title="No roles match that search" description="Try a technology such as SQL, React, cloud or security." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {careers.map((career) => {
            const score = matches.find((match) => match.career.id === career.id)?.score;
            const isPreferred = preferredCareer?.id === career.id;
            return (
              <button
                key={career.id}
                type="button"
                onClick={() => setSelectedId(career.id)}
                className={`flex flex-col rounded-xl border bg-white p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-lift ${
                  isPreferred ? 'border-teal-400 ring-1 ring-teal-200' : 'border-navy-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-teal-300">
                    <BriefcaseBusiness className="h-4 w-4" />
                  </span>
                  {isPreferred ? <Badge tone="success">Preferred</Badge> : score !== undefined ? <Badge tone="brand">{score}% fit</Badge> : <Badge tone="neutral">Not assessed</Badge>}
                </div>
                <h2 className="mt-3 font-display text-base font-semibold text-navy-900">{career.title}</h2>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-navy-500">{career.description}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {career.technologies.slice(0, 4).map((technology) => (
                    <span key={technology} className="rounded-full bg-navy-50 px-2 py-0.5 text-[10px] font-medium text-navy-500">{technology}</span>
                  ))}
                </div>
                {score !== undefined ? (
                  <div className="mt-3">
                    <ProgressBar value={score} className="h-1.5" />
                  </div>
                ) : null}
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                  View role profile <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      <Alert tone="info" title="How to read alignment percentages">
        Career alignment compares your evidenced levels with each role’s weighted competency requirements. A missing competency is
        treated as “not yet demonstrated” and reported explicitly. These percentages are guidance, not predictions, and never
        restrict what you may choose.
      </Alert>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.title ?? 'Career'}
        description={selected?.description}
        size="lg"
        footer={
          <>
            <Link to="/app/career-validation">
              <Button variant="secondary" icon={Target}>Career validation</Button>
            </Link>
            <Button variant="teal" icon={CheckCircle2} loading={busy} onClick={() => void chooseCareer()}>
              Set as preferred career
            </Button>
          </>
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-navy-50 p-4">
              <div className="flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">Current alignment</p>
                <p className="mt-1 font-display text-2xl font-semibold text-navy-900">
                  {selectedScore !== undefined ? `${selectedScore}%` : 'Not assessed'}
                </p>
                <p className="text-xs text-navy-500">
                  {selectedMatch ? `${selectedMatch.contributions.filter((entry) => entry.status === 'met').length} of ${selectedMatch.contributions.length} requirements met` : 'Take the assessment to calculate alignment.'}
                </p>
              </div>
              {selectedScore !== undefined ? <ProgressBar value={selectedScore} className="w-32" /> : <Compass className="h-8 w-8 text-navy-300" />}
            </div>

            <section>
              <h3 className="text-sm font-semibold text-navy-900">Required competencies</h3>
              <div className="mt-2 overflow-hidden rounded-lg border border-navy-100">
                <table className="w-full text-left text-xs">
                  <thead className="bg-navy-50/70 uppercase tracking-wide text-navy-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Domain</th>
                      <th className="px-3 py-2 font-semibold">Weight</th>
                      <th className="px-3 py-2 font-semibold">Required</th>
                      <th className="px-3 py-2 font-semibold">Your level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-50">
                    {requirements.map((requirement) => {
                      const competence = data.competencies.find((entry) => entry.domainId === requirement.domainId);
                      const domain = data.domains.find((entry) => entry.id === requirement.domainId);
                      const current = competence?.computedLevel ?? 0;
                      return (
                        <tr key={requirement.id}>
                          <td className="px-3 py-2 text-navy-700">{domain?.name}</td>
                          <td className="px-3 py-2 text-navy-500">{Math.round(requirement.weight * 100)}%</td>
                          <td className="px-3 py-2 text-navy-500">{PROFICIENCY_LEVELS[requirement.minLevel].short}</td>
                          <td className="px-3 py-2">
                            <span className={current >= requirement.minLevel ? 'font-semibold text-teal-700' : current > 0 ? 'font-semibold text-amber-700' : 'text-navy-400'}>
                              {current > 0 ? PROFICIENCY_LEVELS[current].short : 'No evidence'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <section>
                <h3 className="text-sm font-semibold text-navy-900">Responsibilities</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-navy-600">
                  {selected.responsibilities.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </section>
              <section>
                <h3 className="text-sm font-semibold text-navy-900">Technologies</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.technologies.map((technology) => (
                    <span key={technology} className="rounded-full border border-navy-200 px-2 py-0.5 text-[11px] text-navy-600">{technology}</span>
                  ))}
                </div>
              </section>
              <section>
                <h3 className="text-sm font-semibold text-navy-900">Recommended certifications</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-navy-600">
                  {selected.recommendedCertifications.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </section>
              <section>
                <h3 className="text-sm font-semibold text-navy-900">Suggested projects</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-navy-600">
                  {selected.suggestedProjects.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </section>
            </div>

            <section>
              <h3 className="text-sm font-semibold text-navy-900">Development recommendations</h3>
              <ul className="mt-2 space-y-1.5 text-xs text-navy-600">
                {selected.recommendations.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-teal-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
