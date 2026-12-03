import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CircleDashed, Eye, EyeOff, FileText, Link2, Printer, Share2, ShieldAlert } from 'lucide-react';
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
import { formatDate } from '../../lib/utils';
import { Link } from 'react-router-dom';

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
      data.settings?.sectionVisibility ??
        Object.fromEntries(PORTFOLIO_SECTIONS.map((section) => [section.key, true])),
    );
    setSlug(data.settings?.slug ?? `${data.profile?.firstName ?? 'student'}-${data.profile?.lastName ?? ''}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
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

  const saveVisibility = async (key: string, value: boolean) => {
    const next = { ...visibility, [key]: value };
    setVisibility(next);
    try {
      if (data.settings) {
        await dataAdapter.update('portfolioSettings', data.settings.id, { sectionVisibility: next, updatedAt: new Date().toISOString() });
      } else if (profile) {
        await dataAdapter.create('portfolioSettings', {
          studentId: profile.id,
          headline: `${profile.course} student`,
          theme: 'modern',
          sectionVisibility: next,
          isPublic: false,
          slug,
          updatedAt: new Date().toISOString(),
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
        eyebrow="Resume & professional portfolio"
        title="Your professional record"
        description="Build the portfolio from records you already entered. Grades, assessment answers and contact details stay private by default."
        actions={
          <>
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print / Save as PDF</Button>
            <Button variant="teal" icon={Share2} onClick={() => setShareOpen(true)}>Sharing settings</Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Resume preview" description="This is the exact content used for printing and PDF export." action={<Badge tone="neutral">Private draft</Badge>} />
          <div className="max-h-[70vh] overflow-y-auto bg-navy-50/50 p-4 sm:p-6">
            <div className="print-area mx-auto max-w-2xl rounded-lg bg-white p-6 shadow-card sm:p-8">
              <header className="border-b-2 border-navy-900 pb-4">
                <h1 className="font-display text-2xl font-semibold text-navy-900">{profile?.firstName} {profile?.lastName}</h1>
                <p className="mt-1 text-sm font-medium text-brand-700">{data.settings?.headline || `${profile?.course} student`}</p>
                <p className="mt-1 text-xs text-navy-500">
                  {profile?.contactEmail}{profile?.phone ? ` · ${profile.phone}` : ''}{profile?.address ? ` · ${profile.address}` : ''}
                </p>
              </header>

              {isVisible('summary') && profile?.professionalSummary ? (
                <section className="mt-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-500">Professional summary</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-navy-700">{profile.professionalSummary}</p>
                </section>
              ) : null}

              {isVisible('education') ? (
                <section className="mt-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-500">Education</h2>
                  <p className="mt-1.5 text-xs font-semibold text-navy-800">{profile?.institution}</p>
                  <p className="text-xs text-navy-600">{profile?.course} · Year {profile?.yearLevel}</p>
                  {profile?.academicHistory ? <p className="mt-1 text-xs leading-relaxed text-navy-500">{profile.academicHistory}</p> : null}
                </section>
              ) : null}

              {isVisible('competencies') ? (
                <section className="mt-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-500">Technical competencies</h2>
                  <div className="mt-1.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                    {data.competencies
                      .filter((competency) => competency.computedLevel > 0)
                      .map((competency) => {
                        const domain = data.domains.find((entry) => entry.id === competency.domainId);
                        return (
                          <p key={competency.id} className="text-xs text-navy-700">
                            {domain?.name} <span className="text-navy-400">— {PROFICIENCY_LEVELS[competency.computedLevel].short}</span>
                          </p>
                        );
                      })}
                  </div>
                </section>
              ) : null}

              {isVisible('projects') && completedProjects.length > 0 ? (
                <section className="mt-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-500">Projects</h2>
                  <div className="mt-1.5 space-y-2.5">
                    {completedProjects.map((project) => (
                      <div key={project.id}>
                        <p className="text-xs font-semibold text-navy-800">{project.title} <span className="font-normal text-navy-400">· {formatDate(project.completionDate)}</span></p>
                        <p className="text-[11px] leading-relaxed text-navy-600">{project.description}</p>
                        <p className="text-[11px] text-navy-500"><span className="font-medium">Contribution:</span> {project.contribution}</p>
                        <p className="text-[10px] text-navy-400">{project.technologies.join(' · ')}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {isVisible('certifications') && verifiedCertifications.length > 0 ? (
                <section className="mt-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-500">Verified certifications</h2>
                  <ul className="mt-1.5 space-y-1">
                    {verifiedCertifications.map((certification) => (
                      <li key={certification.id} className="text-xs text-navy-700">
                        {certification.name} <span className="text-navy-400">— {certification.issuer}, {formatDate(certification.issueDate)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {isVisible('career') && preferredCareer ? (
                <section className="mt-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-500">Career direction</h2>
                  <p className="mt-1.5 text-xs text-navy-700">
                    {preferredCareer.title}
                    {latestValidation ? ` · ${latestValidation.classification} (${latestValidation.score}%)` : ''}
                  </p>
                </section>
              ) : null}

              {isVisible('softSkills') && (profile?.softSkills.length ?? 0) > 0 ? (
                <section className="mt-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-500">Soft skills</h2>
                  <p className="mt-1.5 text-xs text-navy-700">{profile?.softSkills.join(' · ')}</p>
                </section>
              ) : null}

              <footer className="mt-6 border-t border-navy-100 pt-2 text-[10px] text-navy-400">
                Generated with SkillFolio · {formatDate(new Date().toISOString())} · Unverified claims are excluded.
              </footer>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-4">
              <Ring value={portfolio.percent} size={96} label="Complete" />
              <div>
                <p className="font-display text-lg font-semibold text-navy-900">{portfolio.completeCount} of {portfolio.totalCount} sections</p>
                <p className="mt-1 text-xs leading-relaxed text-navy-500">
                  Section weights total 100%. Hidden sections do not count toward completion.
                </p>
              </div>
            </div>
            <div className="mt-4">
              <ProgressBar value={portfolio.percent} tone="teal" />
            </div>
          </Card>

          <Card>
            <CardHeader title="Sections & visibility" description="Control what a reader sees. Private information is never included." />
            <div className="divide-y divide-navy-50">
              {portfolio.sections.map((section) => (
                <div key={section.key} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-navy-800">
                      {section.complete ? <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> : <CircleDashed className="h-3.5 w-3.5 text-navy-300" />}
                      {section.label}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-navy-400">{section.detail}</p>
                    {section.awaitingEvidence ? <Badge tone="warning" className="mt-1">awaiting evidence</Badge> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isVisible(section.key) ? <Eye className="h-3.5 w-3.5 text-navy-400" /> : <EyeOff className="h-3.5 w-3.5 text-navy-300" />}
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
            <CardHeader title="Share your portfolio" description={runtime?.mode === 'server' ? 'Public links are served by the SkillFolio API.' : 'Public links are unavailable in static mode.'} />
            <div className="space-y-3 p-5">
              {runtime?.mode === 'server' ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-navy-800">Public portfolio</p>
                      <p className="text-[11px] text-navy-400">{data.settings?.isPublic ? 'Anyone with the link can view verified sections.' : 'Only you can see your portfolio.'}</p>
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
                <p className="flex items-start gap-2 text-xs leading-relaxed text-navy-500">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  Static mode keeps every record in your browser. A public link would need a shared server to retrieve it, so sharing
                  is disabled rather than pretending it works. Deploy the server mode to enable portfolio links.
                </p>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-navy-500">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <p>
                <strong className="text-navy-800">PDF export:</strong> use Print / Save as PDF and choose “Save as PDF” in the
                browser dialog. Grades, assessment answers and contact details are excluded from the public view; your resume
                preview includes your contact details for your own download.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {shareOpen && runtime?.mode === 'server' ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Sharing settings">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-lift">
            <h2 className="font-display text-lg font-semibold text-navy-900">Portfolio sharing</h2>
            <p className="mt-1 text-xs leading-relaxed text-navy-500">
              A public link shows only the sections you enabled and only verified evidence. Grades and assessment responses are
              never included.
            </p>
            <div className="mt-4 space-y-3">
              <Field label="Portfolio link name" hint="letters, numbers and hyphens">
                <Input value={slug} onChange={(event) => setSlug(event.target.value.replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase())} />
              </Field>
              <div className="rounded-lg bg-navy-50 p-3 text-xs text-navy-600">
                <p className="font-semibold text-navy-800">Your link</p>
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
    </div>
  );
}
