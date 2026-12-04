import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  CircleDashed,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
  Printer,
  Share2,
  ShieldAlert,
  Sparkles,
  Trophy,
  UserRound,
} from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useAuth, errorMessage } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { dataAdapter } from '../../services';
import { PORTFOLIO_SECTIONS, PROFICIENCY_LEVELS } from '../../shared/constants';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  Ring,
  Spinner,
  Toggle,
} from '../../components/ui';
import { formatDate, initials } from '../../lib/utils';
import type { PortfolioSettings } from '../../types';

export default function StudentPortfolio() {
  const { data, loading, refresh, portfolio, preferredCareer, latestValidation } = useWorkspace();
  const { runtime } = useAuth();
  const { push } = useToast();
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});
  const [shareOpen, setShareOpen] = useState(false);
  const [slug, setSlug] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setVisibility(
      data.settings?.sectionVisibility ?? Object.fromEntries(PORTFOLIO_SECTIONS.map((section) => [section.key, true])),
    );
    setSlug(
      data.settings?.slug ??
        `${data.profile?.firstName ?? 'student'}-${data.profile?.lastName ?? ''}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    );
  }, [data]);

  const verifiedCertifications = useMemo(
    () => (data?.certifications ?? []).filter((certification) => certification.status === 'verified'),
    [data],
  );
  const completedProjects = useMemo(
    () => (data?.projects ?? []).filter((project) => project.status === 'completed'),
    [data],
  );

  if (loading || !data) return <Spinner label="Building your portfolio" />;

  const profile = data.profile;
  const isVisible = (key: string) => visibility[key] !== false;
  const displayName = `${profile?.firstName ?? ''} ${profile?.lastName ?? ''}`.trim() || 'Your name';
  const evidenced = data.competencies.filter((competency) => competency.computedLevel > 0);

  const saveVisibility = async (key: string, value: boolean) => {
    const next = { ...visibility, [key]: value };
    setVisibility(next);
    try {
      const now = new Date().toISOString();
      if (data.settings) {
        await dataAdapter.update('portfolioSettings', data.settings.id, {
          sectionVisibility: next,
          updatedAt: now,
        });
      } else if (profile) {
        await dataAdapter.create('portfolioSettings', {
          studentId: profile.id,
          headline: `${profile.course} student`,
          theme: 'modern',
          sectionVisibility: next,
          isPublic: false,
          slug,
          updatedAt: now,
        });
      }
      await refresh();
      push(value ? 'Section shown on the portfolio.' : 'Section hidden from the portfolio.', 'success');
    } catch (saveError) {
      setVisibility(visibility);
      push(errorMessage(saveError), 'error');
    }
  };

  const share = async (isPublic: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const result = await dataAdapter.runAction<{ supported: boolean; message: string }>('portfolio.share', { isPublic, slug });
      await refresh();
      push(result.message, result.supported ? 'success' : 'info');
      setShareOpen(false);
    } catch (shareError) {
      setError(errorMessage(shareError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Professional presentation"
        title="Portfolio & sharing"
        description="A reader-facing view of your professional identity, assembled from your records. You decide which sections are visible; grades and assessment responses are never shown."
        actions={
          <>
            <Link to="/app/resume">
              <Button variant="secondary" icon={FileText}>Resume builder</Button>
            </Link>
            <Button variant="teal" icon={Share2} onClick={() => setShareOpen(true)} disabled={runtime?.mode !== 'server'}>
              Sharing settings
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Portfolio preview"
            description={runtime?.mode === 'server' ? 'This is what a reader with the link sees, filtered by your visibility settings.' : 'Local preview. Static mode cannot publish a link to another device.'}
            action={<Badge tone={data.settings?.isPublic ? 'success' : 'neutral'}>{data.settings?.isPublic ? 'Published' : 'Preview'}</Badge>}
          />
          <div className="max-h-[76vh] overflow-y-auto bg-canvas-soft/60 p-4 sm:p-6">
            <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
              <div className="panel-deep relative px-6 py-7">
                <div className="relative flex flex-wrap items-center gap-4">
                  {profile?.photoUrl ? (
                    <img src={profile.photoUrl} alt="" className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white/20" />
                  ) : (
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 font-display text-lg font-semibold text-white ring-1 ring-white/15">
                      {initials(displayName)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h1 className="font-display text-xl font-semibold text-white">{displayName}</h1>
                    <p className="mt-0.5 text-sm text-teal-200">{data.settings?.headline || `${profile?.course ?? 'IT'} student`}</p>
                    <p className="mt-1 text-xs text-white/55">
                      {profile?.institution}{profile?.address ? ` · ${profile.address}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-5 px-6 py-6 text-sm">
                {isVisible('summary') && profile?.professionalSummary ? (
                  <section>
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">About</h2>
                    <p className="mt-1.5 leading-relaxed text-ink-soft">{profile.professionalSummary}</p>
                    {profile.careerObjective ? <p className="mt-2 italic leading-relaxed text-ink-muted">{profile.careerObjective}</p> : null}
                  </section>
                ) : null}

                {isVisible('education') ? (
                  <section>
                    <h2 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">
                      <GraduationCap className="h-3.5 w-3.5" /> Education
                    </h2>
                    <p className="mt-1.5 font-semibold text-ink">{profile?.institution}</p>
                    <p className="text-ink-muted">{profile?.course} · Year {profile?.yearLevel}</p>
                    {profile?.academicHistory ? <p className="mt-1 text-xs leading-relaxed text-ink-muted">{profile.academicHistory}</p> : null}
                  </section>
                ) : null}

                {isVisible('competencies') && evidenced.length > 0 ? (
                  <section>
                    <h2 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">
                      <Sparkles className="h-3.5 w-3.5" /> Demonstrated competencies
                    </h2>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {evidenced.map((competency) => {
                        const domain = data.domains.find((entry) => entry.id === competency.domainId);
                        return (
                          <div key={competency.id} className="rounded-lg border border-line bg-canvas-soft/60 px-2.5 py-1.5">
                            <p className="text-xs font-medium text-ink">{domain?.name}</p>
                            <p className="text-[11px] text-ink-subtle">{PROFICIENCY_LEVELS[competency.computedLevel].short}</p>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ) : null}

                {isVisible('projects') && completedProjects.length > 0 ? (
                  <section>
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">Selected projects</h2>
                    <div className="mt-2 space-y-3">
                      {completedProjects.map((project) => (
                        <div key={project.id} className="rounded-xl border border-line p-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold text-ink">{project.title}</p>
                            <span className="text-[11px] text-ink-subtle">{formatDate(project.completionDate)}</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{project.description}</p>
                          {project.contribution ? (
                            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                              <span className="font-semibold text-ink-soft">Contribution:</span> {project.contribution}
                            </p>
                          ) : null}
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-subtle">
                            {project.technologies.join(' · ')}
                            {project.githubUrl ? (
                              <a href={project.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-brand-700 hover:underline">
                                Code <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                            {project.liveUrl ? (
                              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-brand-700 hover:underline">
                                Live <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}

                {isVisible('certifications') && verifiedCertifications.length > 0 ? (
                  <section>
                    <h2 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">
                      <Award className="h-3.5 w-3.5" /> Verified credentials
                    </h2>
                    <ul className="mt-1.5 space-y-1">
                      {verifiedCertifications.map((certification) => (
                        <li key={certification.id} className="text-xs text-ink-soft">
                          <span className="font-semibold">{certification.name}</span>
                          <span className="text-ink-subtle"> — {certification.issuer}, {formatDate(certification.issueDate)}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {data.achievements.length > 0 && (isVisible('career') || isVisible('softSkills')) ? (
                  <section>
                    <h2 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">
                      <Trophy className="h-3.5 w-3.5" /> Experience & recognition
                    </h2>
                    <ul className="mt-1.5 space-y-1">
                      {data.achievements
                        .slice()
                        .sort((a, b) => (a.date < b.date ? 1 : -1))
                        .slice(0, 6)
                        .map((entry) => (
                          <li key={entry.id} className="text-xs text-ink-soft">
                            <span className="font-semibold">{entry.title}</span>
                            <span className="text-ink-subtle"> — {entry.organization}, {formatDate(entry.date)}</span>
                          </li>
                        ))}
                    </ul>
                  </section>
                ) : null}

                {isVisible('softSkills') && ((profile?.softSkills.length ?? 0) > 0 || (profile?.strengths?.length ?? 0) > 0) ? (
                  <section>
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">Strengths</h2>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {[...(profile?.softSkills ?? []), ...(profile?.strengths ?? [])].map((item) => (
                        <span key={item} className="rounded-full border border-line bg-canvas-soft px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                          {item}
                        </span>
                      ))}
                    </div>
                  </section>
                ) : null}

                {isVisible('career') && preferredCareer ? (
                  <section>
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">Career direction</h2>
                    <p className="mt-1.5 text-xs text-ink-soft">
                      {preferredCareer.title}
                      {latestValidation ? ` · ${latestValidation.classification}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-ink-subtle">
                      {latestValidation
                        ? 'Alignment is a system-generated indicator computed from evidenced competencies; it is guidance, not a prediction.'
                        : 'Career direction is recorded from the student profile.'}
                    </p>
                  </section>
                ) : null}

                <footer className="border-t border-line pt-2 text-[10px] text-ink-subtle">
                  Published with PROFUMES · contact details are shared only when the student includes them.
                </footer>
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-4">
              <Ring value={portfolio.percent} size={92} label="Complete" />
              <div>
                <p className="font-display text-base font-semibold text-ink">{portfolio.completeCount} of {portfolio.totalCount} sections</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Weighted completion. Hidden sections do not count as complete.
                </p>
              </div>
            </div>
            <ProgressBar value={portfolio.percent} tone="teal" className="mt-4" />
          </Card>

          <Card>
            <CardHeader title="Visibility" description="Control what a reader sees. Private fields are never included." />
            <div className="divide-y divide-line">
              {portfolio.sections.map((section) => (
                <div key={section.key} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      {section.complete ? <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> : <CircleDashed className="h-3.5 w-3.5 text-ink-subtle" />}
                      {section.label}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-ink-subtle">{section.detail}</p>
                    {section.awaitingEvidence ? <Badge tone="warning" className="mt-1">awaiting evidence</Badge> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isVisible(section.key) ? <Eye className="h-3.5 w-3.5 text-ink-subtle" /> : <EyeOff className="h-3.5 w-3.5 text-ink-subtle" />}
                    <Toggle
                      label={`Show ${section.label}`}
                      checked={isVisible(section.key)}
                      onChange={(value) => void saveVisibility(section.key, value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Sharing" description={runtime?.mode === 'server' ? 'Public links are served by the PROFUMES API.' : 'Static mode keeps records in this browser only.'} />
            <div className="space-y-3 p-5">
              {runtime?.mode === 'server' ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-ink">Public portfolio</p>
                      <p className="text-[11px] leading-relaxed text-ink-subtle">
                        {data.settings?.isPublic ? 'Anyone with the link can view your visible sections.' : 'Only you can see this portfolio.'}
                      </p>
                    </div>
                    <Badge tone={data.settings?.isPublic ? 'success' : 'neutral'}>{data.settings?.isPublic ? 'Shared' : 'Private'}</Badge>
                  </div>
                  {data.settings?.isPublic ? (
                    <Link to={`/portfolio/${data.settings.slug}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                      <Link2 className="h-3.5 w-3.5" /> Open public portfolio
                    </Link>
                  ) : null}
                  <Button size="sm" variant="secondary" icon={Share2} onClick={() => setShareOpen(true)}>Manage sharing</Button>
                </>
              ) : (
                <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    A public link needs a shared server to retrieve the record, so publishing is disabled here rather than pretending to work.
                    Run server mode to enable portfolio links; the preview above shows exactly what those sections contain.
                  </span>
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Resume" description="Need a document to attach to an application?" />
            <div className="flex flex-wrap items-center gap-2 p-4">
              <Link to="/app/resume">
                <Button size="sm" icon={FileText}>Open resume builder</Button>
              </Link>
              <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>Print this view</Button>
            </div>
          </Card>
        </div>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {shareOpen && runtime?.mode === 'server' ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-panel/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Sharing settings">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-lift">
            <h2 className="font-display text-lg font-semibold text-ink">Portfolio sharing</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              A public link shows only the sections you enabled and only verified evidence. Grades and assessment responses are never included.
            </p>
            <div className="mt-4 space-y-3">
              <Field label="Portfolio link name" hint="letters, numbers and hyphens">
                <Input value={slug} onChange={(event) => setSlug(event.target.value.replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase())} />
              </Field>
              <div className="rounded-xl bg-canvas-soft p-3 text-xs text-ink-muted">
                <p className="font-semibold text-ink">Your link</p>
                <p className="mt-0.5 break-all text-brand-700">{`/portfolio/${slug || 'your-name'}`}</p>
              </div>
              <div className="flex flex-col gap-2">
                <Button loading={busy} onClick={() => void share(true)}>Publish public link</Button>
                <Button variant="secondary" loading={busy} onClick={() => void share(false)}>Make private</Button>
                <Button variant="ghost" onClick={() => setShareOpen(false)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-ink-subtle">
        <UserRound className="mr-1 inline h-3.5 w-3.5" aria-hidden />
        Portfolio information comes from your profile, academic record, competencies, projects, credentials and experience records. Nothing is inferred.
      </p>
    </div>
  );
}
