import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Download, FileText, LayoutTemplate, Printer, TriangleAlert } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import { Badge, Button, Card, CardHeader, PageHeader, Ring, Spinner } from '../../components/ui';
import { PROFICIENCY_LEVELS, RESUME_LAYOUTS } from '../../shared/constants';
import { formatDate } from '../../lib/utils';
import type { StudentWorkspaceData } from '../../contexts/WorkspaceContext';

type LayoutKey = 'classic' | 'modern' | 'compact';

interface ResumeSections {
  summary: boolean;
  education: boolean;
  skills: boolean;
  experience: boolean;
  projects: boolean;
  certifications: boolean;
  awards: boolean;
  training: boolean;
}

const blankSections: ResumeSections = {
  summary: true,
  education: true,
  skills: true,
  experience: true,
  projects: true,
  certifications: true,
  awards: true,
  training: true,
};

const isExperience = (category: string) => ['internship', 'volunteer', 'freelance'].includes(category);
const isTraining = (category: string) => ['workshop', 'seminar', 'training'].includes(category);

export default function StudentResume() {
  const { data, loading, refresh, academic, preferredCareer } = useWorkspace();
  const { push } = useToast();
  const [layout, setLayout] = useState<LayoutKey>('classic');
  const [sections, setSections] = useState<ResumeSections>(blankSections);
  const [savingLayout, setSavingLayout] = useState(false);

  useEffect(() => {
    const stored = data?.settings?.theme;
    if (stored === 'classic' || stored === 'modern' || stored === 'compact') setLayout(stored);
  }, [data?.settings?.theme]);

  if (loading || !data) return <Spinner label="Assembling your resume" />;

  const profile = data.profile;
  const completedProjects = data.projects.filter((project) => project.status === 'completed');
  const certifications = data.certifications;
  const experience = data.achievements.filter((entry) => isExperience(entry.category));
  const training = data.achievements.filter((entry) => isTraining(entry.category));
  const awards = data.achievements.filter((entry) => !isExperience(entry.category) && !isTraining(entry.category));
  const evidenced = data.competencies
    .filter((competency) => competency.computedLevel > 0)
    .map((competency) => ({
      name: data.domains.find((domain) => domain.id === competency.domainId)?.name ?? 'Domain',
      level: competency.computedLevel,
    }));

  const available = {
    summary: Boolean(profile?.professionalSummary || profile?.careerObjective),
    education: Boolean(profile?.institution && profile?.course),
    skills: (profile?.technicalSkills.length ?? 0) > 0 || evidenced.length > 0,
    experience: experience.length > 0,
    projects: completedProjects.length > 0,
    certifications: certifications.length > 0,
    awards: awards.length > 0,
    training: training.length > 0,
  };

  const enabledCount = (Object.keys(sections) as (keyof ResumeSections)[]).filter((key) => sections[key] && available[key]).length;
  const availableCount = (Object.keys(available) as (keyof ResumeSections)[]).filter((key) => available[key]).length;
  const readiness = Math.round((enabledCount / Math.max(1, availableCount)) * 100);

  const saveLayout = async (next: LayoutKey) => {
    setLayout(next);
    setSavingLayout(true);
    try {
      const now = new Date().toISOString();
      if (data.settings) {
        await dataAdapter.update('portfolioSettings', data.settings.id, { theme: next, updatedAt: now });
      } else if (profile) {
        await dataAdapter.create('portfolioSettings', {
          studentId: profile.id,
          headline: `${profile.course} student`,
          theme: next,
          sectionVisibility: {},
          isPublic: false,
          slug: `${profile.firstName}-${profile.lastName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          updatedAt: now,
        });
      }
      await refresh();
    } catch (saveError) {
      push(errorMessage(saveError), 'error');
    } finally {
      setSavingLayout(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resume development"
        title="Resume builder"
        description="Built only from records you have entered. Empty sections are omitted, self-reported items are labelled, and verified credentials are marked separately."
        actions={
          <>
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>
            <Button icon={Download} onClick={() => window.print()}>Export PDF</Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[20rem_1fr]">
        <div className="no-print space-y-4">
          <Card>
            <CardHeader title="Layout" description={savingLayout ? 'Saving layout…' : 'Saved to your portfolio settings.'} />
            <div className="space-y-2 p-4">
              {RESUME_LAYOUTS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => void saveLayout(option.key)}
                  aria-pressed={layout === option.key}
                  className={`flex w-full gap-3 rounded-xl border p-3 text-left transition ${
                    layout === option.key
                      ? 'border-brand-400 bg-brand-50/70 shadow-soft'
                      : 'border-line hover:border-line-strong hover:bg-canvas-soft'
                  }`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-brand-600 shadow-soft">
                    <LayoutTemplate className="h-4 w-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-ink">{option.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-subtle">{option.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Sections" description="Toggle what appears. Unavailable sections stay hidden." />
            <ul className="divide-y divide-line">
              {(Object.keys(blankSections) as (keyof ResumeSections)[]).map((key) => {
                const labels: Record<keyof ResumeSections, string> = {
                  summary: 'Summary & objective',
                  education: 'Education',
                  skills: 'Technical skills',
                  experience: 'Experience',
                  projects: 'Projects',
                  certifications: 'Credentials',
                  awards: 'Awards & achievements',
                  training: 'Training & seminars',
                };
                const isAvailable = available[key];
                return (
                  <li key={key} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex items-center gap-2 text-xs font-medium text-ink-soft">
                      {sections[key] && isAvailable ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" aria-hidden />
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-full border border-line-strong" aria-hidden />
                      )}
                      {labels[key]}
                    </span>
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-line-strong text-brand-600 focus:ring-brand-500 disabled:opacity-40"
                      checked={sections[key] && isAvailable}
                      disabled={!isAvailable}
                      aria-label={`Include ${labels[key]}`}
                      onChange={(event) => setSections((current) => ({ ...current, [key]: event.target.checked }))}
                    />
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-ink-subtle">
              Grey sections have no records yet.{' '}
              <Link to="/app/experience" className="font-semibold text-brand-700 hover:underline">Add experience</Link>{' '}
              or{' '}
              <Link to="/app/projects" className="font-semibold text-brand-700 hover:underline">add a project</Link>.
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-4">
              <Ring value={readiness} size={84} label="Ready" />
              <div>
                <p className="text-sm font-semibold text-ink">{enabledCount} of {availableCount} available sections</p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
                  Readiness counts sections with real records included in this resume.
                </p>
              </div>
            </div>
          </Card>

          {!available.summary || !available.projects ? (
            <Card className="p-4">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
                <span>
                  {!available.summary ? 'Add a professional summary or objective. ' : ''}
                  {!available.projects ? 'Completed projects strengthen the evidence section. ' : ''}
                  <Link to="/app/profile" className="font-semibold text-brand-700 hover:underline">Open profile</Link>
                </span>
              </p>
            </Card>
          ) : null}
        </div>

        <Card className="overflow-hidden">
          <CardHeader
            className="no-print"
            title="Preview"
            description="Exactly what prints. PDF export uses your browser's print dialog (Save as PDF)."
            action={<Badge tone="neutral">{RESUME_LAYOUTS.find((entry) => entry.key === layout)?.label} layout</Badge>}
          />
          <div className="max-h-[78vh] overflow-y-auto bg-canvas-soft/60 p-4 sm:p-6">
            <div className="print-area resume-sheet mx-auto max-w-3xl bg-white p-6 text-[#16202f] shadow-card sm:p-9">
              <ResumeBody
                data={data}
                layout={layout}
                sections={sections}
                available={available}
                academicAverage={academic.cumulativeAverage}
                standing={academic.standing}
                unitsEarned={academic.unitsEarned}
                evidenced={evidenced}
                preferredCareer={preferredCareer?.title ?? null}
              />
            </div>
          </div>
        </Card>
      </div>

      <p className="no-print flex items-start gap-2 text-xs leading-relaxed text-ink-subtle">
        <FileText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Nothing is added automatically: no invented job titles, no placeholder dates and no fabricated grade. Verified credentials come from
          administrator review; everything else is labelled as self-reported.
        </span>
      </p>
    </div>
  );
}

function ResumeBody({
  data,
  layout,
  sections,
  available,
  academicAverage,
  standing,
  unitsEarned,
  evidenced,
  preferredCareer,
}: {
  data: StudentWorkspaceData;
  layout: LayoutKey;
  sections: ResumeSections;
  available: Record<keyof ResumeSections, boolean>;
  academicAverage: number | null;
  standing: string;
  unitsEarned: number;
  evidenced: { name: string; level: number }[];
  preferredCareer: string | null;
}) {
  const profile = data.profile;
  if (!profile) return <p className="text-sm">Complete your profile to generate a resume.</p>;

  const experience = data.achievements.filter((entry) => isExperience(entry.category)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const training = data.achievements.filter((entry) => isTraining(entry.category)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const awards = data.achievements.filter((entry) => !isExperience(entry.category) && !isTraining(entry.category)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const projects = data.projects.filter((project) => project.status === 'completed').sort((a, b) => ((a.completionDate ?? '') < (b.completionDate ?? '') ? 1 : -1));
  const certifications = [...data.certifications].sort((a, b) => (a.issueDate < b.issueDate ? 1 : -1));
  const name = `${profile.firstName} ${profile.lastName}`.trim();
  const contact = [profile.contactEmail, profile.phone, profile.address].filter(Boolean).join(' · ');
  const show = (key: keyof ResumeSections) => sections[key] && available[key];
  const sidebar = layout === 'modern';

  const heading = (title: string) => (
    <h3
      className={`resume-section-title font-bold uppercase ${
        layout === 'compact' ? 'mb-1 text-[9px] tracking-[0.18em]' : 'mb-1.5 text-[10px] tracking-[0.2em]'
      }`}
      style={{ color: '#3b4a63' }}
    >
      {title}
    </h3>
  );

  const skillsBlock = show('skills') ? (
    <section>
      {heading('Technical skills')}
      <div className="flex flex-wrap gap-1">
        {profile.technicalSkills.map((skill) => (
          <span key={skill} className="rounded border border-[#d7dee9] px-1.5 py-0.5 text-[10px] font-medium" style={{ color: '#243247' }}>
            {skill}
          </span>
        ))}
        {profile.softSkills.map((skill) => (
          <span key={`soft-${skill}`} className="rounded bg-[#f1f4f9] px-1.5 py-0.5 text-[10px] font-medium" style={{ color: '#43536b' }}>
            {skill}
          </span>
        ))}
      </div>
      {evidenced.length > 0 ? (
        <div className="mt-1.5 space-y-0.5">
          {evidenced.map((entry) => (
            <p key={entry.name} className="text-[10px]" style={{ color: '#43536b' }}>
              <span className="font-semibold">{entry.name}</span> — {PROFICIENCY_LEVELS[entry.level].short} (assessed)
            </p>
          ))}
        </div>
      ) : null}
    </section>
  ) : null;

  return (
    <div className={layout === 'compact' ? 'text-[11px] leading-snug' : 'text-xs leading-relaxed'}>
      <header className={sidebar ? '' : 'border-b-2 pb-3'} style={{ borderColor: layout === 'modern' ? 'transparent' : '#1d2b42' }}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className={`font-display font-semibold tracking-tight ${layout === 'compact' ? 'text-xl' : 'text-2xl'}`} style={{ color: '#101c2e' }}>
              {name}
            </h1>
            <p className="mt-0.5 text-[11px] font-semibold" style={{ color: '#2f5fa8' }}>
              {data.settings?.headline || `${profile.course} student`}
            </p>
            <p className="mt-1 text-[10px]" style={{ color: '#5b6b82' }}>{contact}</p>
          </div>
          {profile.photoUrl ? (
            <img src={profile.photoUrl} alt="" className="h-16 w-16 rounded object-cover" />
          ) : null}
        </div>
      </header>

      <div className={sidebar ? 'mt-4 grid gap-5 sm:grid-cols-[1.65fr_1fr]' : 'mt-4 space-y-3.5'}>
        <div className="space-y-3.5">
          {show('summary') ? (
            <section>
              {heading('Professional summary')}
              {profile.professionalSummary ? <p>{profile.professionalSummary}</p> : null}
              {profile.careerObjective ? <p className="mt-1 italic" style={{ color: '#43536b' }}>{profile.careerObjective}</p> : null}
            </section>
          ) : null}

          {show('experience') ? (
            <section>
              {heading('Experience')}
              <div className="space-y-2">
                {experience.map((entry) => (
                  <div key={entry.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <p className="font-semibold" style={{ color: '#182538' }}>{entry.title}</p>
                      <p className="text-[10px]" style={{ color: '#64748b' }}>{formatDate(entry.date)}</p>
                    </div>
                    <p className="text-[10px] font-medium" style={{ color: '#43536b' }}>{entry.organization}</p>
                    <p className="mt-0.5">{entry.description}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {show('projects') ? (
            <section>
              {heading('Projects')}
              <div className="space-y-2">
                {projects.map((project) => (
                  <div key={project.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <p className="font-semibold" style={{ color: '#182538' }}>{project.title}</p>
                      <p className="text-[10px]" style={{ color: '#64748b' }}>{project.completionDate ? formatDate(project.completionDate) : ''}</p>
                    </div>
                    <p className="mt-0.5">{project.description}</p>
                    {project.contribution ? (
                      <p className="mt-0.5"><span className="font-semibold">Contribution:</span> {project.contribution}</p>
                    ) : null}
                    {project.technologies.length > 0 ? (
                      <p className="text-[10px]" style={{ color: '#64748b' }}>{project.technologies.join(' · ')}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {show('education') ? (
            <section>
              {heading('Education')}
              <p className="font-semibold" style={{ color: '#182538' }}>{profile.institution}</p>
              <p>{profile.course} · Year {profile.yearLevel}</p>
              {academicAverage !== null ? (
                <p className="text-[10px]" style={{ color: '#43536b' }}>
                  Cumulative average {academicAverage.toFixed(2)} ({standing}) · {unitsEarned} units earned
                </p>
              ) : null}
              {profile.academicHistory ? <p className="mt-0.5">{profile.academicHistory}</p> : null}
            </section>
          ) : null}

          {show('awards') ? (
            <section>
              {heading('Awards & achievements')}
              <ul className="space-y-1">
                {awards.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span><span className="font-semibold">{entry.title}</span> — {entry.organization}</span>
                    <span className="text-[10px]" style={{ color: '#64748b' }}>{formatDate(entry.date)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="space-y-3.5">
          {show('skills') ? (sidebar ? <div className="rounded bg-[#f4f6fa] p-3">{skillsBlock}</div> : skillsBlock) : null}

          {show('certifications') ? (
            <section>
              {heading('Credentials')}
              <ul className="space-y-1">
                {certifications.map((entry) => (
                  <li key={entry.id}>
                    <span className="font-semibold">{entry.name}</span>
                    <span className="block text-[10px]" style={{ color: '#64748b' }}>
                      {entry.issuer} · {formatDate(entry.issueDate)}
                      {entry.status === 'verified' ? ' · verified' : ' · self-reported'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {show('training') ? (
            <section>
              {heading('Training & seminars')}
              <ul className="space-y-0.5">
                {training.map((entry) => (
                  <li key={entry.id}>
                    <span className="font-semibold">{entry.title}</span>
                    <span className="block text-[10px]" style={{ color: '#64748b' }}>{entry.organization} · {formatDate(entry.date)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {preferredCareer ? (
            <section>
              {heading('Career direction')}
              <p>{preferredCareer}</p>
            </section>
          ) : null}

          {profile.technicalInterests && profile.technicalInterests.length > 0 ? (
            <section>
              {heading('Areas of interest')}
              <p>{profile.technicalInterests.join(' · ')}</p>
            </section>
          ) : null}

          {profile.strengths && profile.strengths.length > 0 ? (
            <section>
              {heading('Strengths')}
              <p>{profile.strengths.join(' · ')}</p>
            </section>
          ) : null}
        </div>
      </div>

      <footer className="mt-5 flex items-center justify-between border-t pt-1.5 text-[9px]" style={{ borderColor: '#dde4ee', color: '#7c8ba0' }}>
        <span>Generated with PROFUMES · {formatDate(new Date().toISOString())}</span>
        <span className="no-print">{profile.contactEmail}</span>
      </footer>
    </div>
  );
}
