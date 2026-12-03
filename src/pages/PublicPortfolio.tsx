import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GraduationCap, Link2Off, Loader2 } from 'lucide-react';
import { dataAdapter } from '../services';
import { Badge, Card } from '../components/ui';
import { PROFICIENCY_LEVELS } from '../shared/constants';
import { formatDate } from '../lib/utils';

interface PublicPortfolio {
  profile: {
    firstName: string;
    lastName: string;
    institution: string;
    course: string;
    yearLevel: number;
    professionalSummary: string | null;
    technicalSkills: string[];
    softSkills: string[];
    photoUrl: string | null;
  };
  competencies: { domain: string; level: number; color: string }[];
  projects: { title: string; description: string; technologies: string[]; contribution: string; githubUrl: string | null; liveUrl: string | null; completionDate: string | null }[];
  certifications: { name: string; issuer: string; issueDate: string }[];
  achievements: { title: string; organization: string; date: string; description: string }[];
  career: { title: string; description: string } | null;
  validation: { score: number; classification: string } | null;
  generatedAt: string;
}

export default function PublicPortfolioPage() {
  const { slug } = useParams();
  const [portfolio, setPortfolio] = useState<PublicPortfolio | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!slug || !dataAdapter.getPublicPortfolio) {
        setLoading(false);
        return;
      }
      const result = (await dataAdapter.getPublicPortfolio(slug)) as PublicPortfolio | null;
      if (active) {
        setPortfolio(result);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-50">
        <Loader2 className="h-6 w-6 animate-spin text-navy-400" />
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-50 px-4">
        <Card className="max-w-md p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy-100 text-navy-500">
            <Link2Off className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-xl font-semibold text-navy-900">This portfolio is not shared</h1>
          <p className="mt-2 text-sm text-navy-500">
            The link may be incorrect, or the student has not published their portfolio. In static mode, public links are
            disabled because records live only in the student's browser.
          </p>
          <Link to="/" className="mt-5 inline-block text-sm font-semibold text-brand-700 hover:underline">
            Learn about SkillFolio
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-50/60">
      <header className="border-b border-navy-100 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-teal-300">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-semibold text-navy-900">SkillFolio portfolio</span>
          </Link>
          <Badge tone="neutral">Shared by the student</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6">
        <Card className="p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">Professional portfolio</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-navy-900">
            {portfolio.profile.firstName} {portfolio.profile.lastName}
          </h1>
          <p className="mt-1 text-sm font-medium text-navy-600">
            {portfolio.profile.course} · Year {portfolio.profile.yearLevel} · {portfolio.profile.institution}
          </p>
          {portfolio.profile.professionalSummary ? (
            <p className="mt-4 text-sm leading-relaxed text-navy-600">{portfolio.profile.professionalSummary}</p>
          ) : null}
          {portfolio.career ? (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-navy-50 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-navy-400">Career direction</span>
              <span className="text-sm font-semibold text-navy-900">{portfolio.career.title}</span>
              {portfolio.validation ? (
                <Badge tone="success">{portfolio.validation.classification}</Badge>
              ) : null}
            </div>
          ) : null}
        </Card>

        {portfolio.competencies.length > 0 ? (
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold text-navy-900">Demonstrated competencies</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {portfolio.competencies.map((competency) => (
                <div key={competency.domain} className="rounded-lg border border-navy-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-navy-800">{competency.domain}</span>
                    <span className="text-xs font-semibold" style={{ color: competency.color }}>
                      Level {competency.level}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-navy-400">
                    {PROFICIENCY_LEVELS.find((entry) => entry.level === competency.level)?.short}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {portfolio.projects.length > 0 ? (
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold text-navy-900">Completed projects</h2>
            <div className="mt-4 space-y-4">
              {portfolio.projects.map((project) => (
                <div key={project.title} className="rounded-lg border border-navy-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-navy-900">{project.title}</h3>
                    <span className="text-xs text-navy-400">{formatDate(project.completionDate)}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{project.description}</p>
                  <p className="mt-2 text-xs leading-relaxed text-navy-500"><span className="font-semibold">Contribution:</span> {project.contribution}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {project.technologies.map((technology) => (
                      <span key={technology} className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-medium text-navy-600">
                        {technology}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {portfolio.certifications.length > 0 ? (
            <Card className="p-6">
              <h2 className="font-display text-lg font-semibold text-navy-900">Verified certifications</h2>
              <ul className="mt-3 space-y-2">
                {portfolio.certifications.map((certification) => (
                  <li key={certification.name} className="text-sm text-navy-700">
                    <span className="font-medium">{certification.name}</span>
                    <span className="block text-xs text-navy-400">{certification.issuer} · {formatDate(certification.issueDate)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          {portfolio.achievements.length > 0 ? (
            <Card className="p-6">
              <h2 className="font-display text-lg font-semibold text-navy-900">Achievements</h2>
              <ul className="mt-3 space-y-2">
                {portfolio.achievements.map((achievement) => (
                  <li key={achievement.title} className="text-sm text-navy-700">
                    <span className="font-medium">{achievement.title}</span>
                    <span className="block text-xs text-navy-400">{achievement.organization} · {formatDate(achievement.date)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        {portfolio.profile.softSkills.length > 0 ? (
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold text-navy-900">Soft skills</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {portfolio.profile.softSkills.map((skill) => (
                <span key={skill} className="rounded-full border border-navy-200 px-3 py-1 text-xs font-medium text-navy-600">{skill}</span>
              ))}
            </div>
          </Card>
        ) : null}

        <p className="pb-6 text-center text-xs text-navy-400">
          Generated {formatDate(portfolio.generatedAt)} · Only sections the student chose to share are shown.
        </p>
      </main>
    </div>
  );
}
