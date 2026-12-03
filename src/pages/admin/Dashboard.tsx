import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  ChartNoAxesCombined,
  ClipboardCheck,
  Compass,
  FileWarning,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAdminData, academicFor, portfolioFor, latestValidationFor, preferredCareerFor, studentUsers } from '../../hooks/useAdminData';
import { Badge, Card, CardHeader, EmptyState, PageHeader, ProgressBar, Select, Spinner, StatCard } from '../../components/ui';
import { ComparisonChart, DomainBarChart } from '../../components/charts';
import { formatDate, relativeTime } from '../../lib/utils';

const buckets = [
  { label: '90–100', min: 90, max: 101, tone: '#1fae9b' },
  { label: '85–89', min: 85, max: 89.999, tone: '#0c91f0' },
  { label: '80–84', min: 80, max: 84.999, tone: '#6a97cd' },
  { label: '75–79', min: 75, max: 79.999, tone: '#e39a3b' },
  { label: 'Below 75', min: 0, max: 74.999, tone: '#e05a6d' },
];

export default function AdminDashboard() {
  const { data, loading, error } = useAdminData();
  const [logWindow, setLogWindow] = useState('30');

  const metrics = useMemo(() => {
    if (!data) return null;
    const students = studentUsers(data);
    const profiles = data.profiles;
    const academicByStudent = new Map(profiles.map((profile) => [profile.id, academicFor(data, profile.id)]));
    const portfolioByStudent = new Map(profiles.map((profile) => [profile.id, portfolioFor(data, profile)]));
    const assessed = profiles.filter((profile) => data.attempts.some((attempt) => attempt.studentId === profile.id));
    const averages = [...academicByStudent.values()].map((result) => result.cumulativeAverage).filter((value): value is number => value !== null);
    const portfolioAverage = profiles.length
      ? profiles.reduce((total, profile) => total + (portfolioByStudent.get(profile.id)?.percent ?? 0), 0) / profiles.length
      : 0;

    const academicDistribution = buckets.map((bucket) => ({
      name: bucket.label,
      count: averages.filter((average) => average >= bucket.min && average < bucket.max).length,
      color: bucket.tone,
    }));

    const domainAverages = data.domains.map((domain) => {
      const levels = data.competencies
        .filter((competency) => competency.domainId === domain.id)
        .map((competency) => competency.computedLevel);
      const averageLevel = levels.length ? levels.reduce<number>((total, level) => total + level, 0) / levels.length : 0;
      return { name: domain.name, percentage: Math.round(averageLevel * 25), color: domain.color };
    });

    const preferences = data.careers
      .map((career) => ({
        name: career.title,
        count: data.preferences.filter((preference) => preference.careerId === career.id && preference.isCurrent).length,
      }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count);

    const classifications = ['Strong Alignment', 'Good Alignment', 'Developing Alignment', 'Needs Further Development'].map((label) => ({
      name: label.replace(' Alignment', ''),
      count: data.validations.filter((validation) => validation.classification === label).length,
    }));

    const pendingCerts = data.certifications.filter((certification) => certification.status === 'pending');
    const pendingGrades = data.grades.filter((grade) => grade.status === 'pending');
    const activeStudents = profiles.filter((profile) => data.users.find((user) => user.id === profile.userId)?.status === 'active');
    const suspended = students.filter((user) => user.status === 'suspended');

    const logs = [...data.logs]
      .filter((log) => {
        if (logWindow === 'all') return true;
        const days = Number(logWindow);
        return Date.now() - new Date(log.createdAt).getTime() <= days * 86400000;
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return {
      students,
      profiles,
      profilesWithPortfolio: profiles.map((profile) => ({
        profile,
        user: data.users.find((user) => user.id === profile.userId),
        academic: academicByStudent.get(profile.id)!,
        portfolio: portfolioByStudent.get(profile.id)!,
        career: preferredCareerFor(data, profile.id),
        validation: latestValidationFor(data, profile.id),
      })),
      assessed,
      portfolioAverage,
      academicDistribution,
      domainAverages,
      preferences,
      classifications,
      pendingCerts,
      pendingGrades,
      activeStudents,
      suspended,
      logs,
      completionRate: data.activities.length
        ? Math.round((data.activities.filter((activity) => activity.status === 'completed').length / data.activities.length) * 100)
        : 0,
    };
  }, [data, logWindow]);

  if (loading || !metrics) return <Spinner label="Loading administrator dashboard" />;
  if (error) return <EmptyState icon={FileWarning} title="Could not load data" description={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title="Institution overview"
        description="Live totals from student records. Seeded demo accounts are included and clearly marked as demo data in student management."
        actions={
          <Select value={logWindow} onChange={(event) => setLogWindow(event.target.value)} className="h-9 w-auto text-xs">
            <option value="30">Activity: last 30 days</option>
            <option value="90">Activity: last 90 days</option>
            <option value="all">Activity: all time</option>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered students" value={metrics.students.length} hint={`${metrics.activeStudents.length} active · ${metrics.suspended.length} suspended`} icon={Users} tone="brand" />
        <StatCard label="Assessment completion" value={`${metrics.profiles.length ? Math.round((metrics.assessed.length / metrics.profiles.length) * 100) : 0}%`} hint={`${metrics.assessed.length} of ${metrics.profiles.length} students`} icon={ClipboardCheck} tone="teal" />
        <StatCard label="Portfolio completion" value={`${Math.round(metrics.portfolioAverage)}%`} hint="Weighted section average across students" icon={BookOpen} tone="navy" />
        <StatCard label="Pending reviews" value={metrics.pendingCerts.length + metrics.pendingGrades.length} hint={`${metrics.pendingCerts.length} certification(s) · ${metrics.pendingGrades.length} grade(s)`} icon={FileWarning} tone="amber" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Academic performance distribution" description="Cumulative averages from verified grade records." />
          <div className="p-5">
            {metrics.academicDistribution.every((bucket) => bucket.count === 0) ? (
              <EmptyState icon={ChartNoAxesCombined} title="No verified averages yet" description="Verify grade records to populate this distribution." />
            ) : (
              <div className="space-y-3">
                {metrics.academicDistribution.map((bucket) => {
                  const max = Math.max(1, ...metrics.academicDistribution.map((entry) => entry.count));
                  return (
                    <div key={bucket.name}>
                      <div className="flex items-center justify-between text-xs text-navy-600">
                        <span>{bucket.name}</span>
                        <span className="font-semibold text-navy-900">{bucket.count} student(s)</span>
                      </div>
                      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-navy-100">
                        <div className="h-full rounded-full" style={{ width: `${(bucket.count / max) * 100}%`, background: bucket.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Certification review" description="Verification outcomes recorded by administrators." />
          <div className="space-y-3 p-5 text-sm">
            {[
              { label: 'Pending review', value: metrics.pendingCerts.length, tone: 'warning' as const },
              { label: 'Verified', value: data!.certifications.filter((entry) => entry.status === 'verified').length, tone: 'success' as const },
              { label: 'Rejected', value: data!.certifications.filter((entry) => entry.status === 'rejected').length, tone: 'danger' as const },
              { label: 'Expired', value: data!.certifications.filter((entry) => entry.status === 'expired').length, tone: 'neutral' as const },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between rounded-lg border border-navy-100 px-3 py-2">
                <span className="text-xs text-navy-600">{row.label}</span>
                <Badge tone={row.tone}>{row.value}</Badge>
              </div>
            ))}
            <Link to="/admin/certifications" className="mt-1 inline-flex text-xs font-semibold text-brand-700 hover:underline">
              Open verification queue
            </Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Competency distribution" description="Average computed level per domain, expressed as a percentage of Advanced." />
          <div className="px-3 pb-4 pt-2">
            <DomainBarChart data={metrics.domainAverages} height={300} />
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Most selected career paths" description="Current preferences only." />
            <div className="p-5">
              {metrics.preferences.length === 0 ? (
                <EmptyState icon={Compass} title="No career preferences yet" description="Students select a preferred career during validation." />
              ) : (
                <ComparisonChart data={metrics.preferences.map((entry) => ({ name: entry.name, score: entry.count }))} height={230} />
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Validation outcomes" description="Classifications recorded across all validation runs." />
            <div className="grid grid-cols-2 gap-2 p-4">
              {metrics.classifications.map((entry) => (
                <div key={entry.name} className="rounded-lg bg-navy-50 px-3 py-2">
                  <p className="text-lg font-semibold text-navy-900">{entry.count}</p>
                  <p className="text-[11px] text-navy-500">{entry.name}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Students needing attention" description="Pending verification, no assessment, or an open support request." />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-navy-50/70 text-[11px] uppercase tracking-wide text-navy-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Student</th>
                  <th className="px-4 py-2.5 font-semibold">Course</th>
                  <th className="px-4 py-2.5 font-semibold">Assessment</th>
                  <th className="px-4 py-2.5 font-semibold">Preferred career</th>
                  <th className="px-4 py-2.5 font-semibold">Portfolio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {metrics.profilesWithPortfolio.slice(0, 6).map(({ profile, academic, career, portfolio }) => (
                  <tr key={profile.id}>
                    <td className="px-4 py-2.5">
                      <p className="text-xs font-semibold text-navy-900">{profile.firstName} {profile.lastName}</p>
                      <p className="text-[11px] text-navy-400">Year {profile.yearLevel}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-navy-500">{profile.course}</td>
                    <td className="px-4 py-2.5 text-xs">
                      {academic.cumulativeAverage === null ? <Badge tone="neutral">No average</Badge> : <span className="font-medium text-navy-700">{academic.cumulativeAverage}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-navy-500">{career?.title ?? '—'}</td>
                    <td className="px-4 py-2.5">
                      <div className="w-24">
                        <ProgressBar value={portfolio?.percent ?? 0} className="h-1.5" />
                        <span className="text-[10px] text-navy-400">{portfolio?.percent ?? 0}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-navy-50 px-4 py-2.5">
            <Link to="/admin/students" className="text-xs font-semibold text-brand-700 hover:underline">Open student management</Link>
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent administrative activity" description={`${metrics.logs.length} event(s) in the selected window.`} />
          <ol className="space-y-3 p-5">
            {metrics.logs.slice(0, 6).map((log) => (
              <li key={log.id} className="flex gap-2.5 text-xs">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy-500">
                  {log.actorRole === 'admin' ? <ShieldCheck className="h-3 w-3" /> : <Activity className="h-3 w-3" />}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-navy-800">{log.action}</p>
                  <p className="line-clamp-2 text-navy-500">{log.details}</p>
                  <p className="text-[10px] text-navy-400">{relativeTime(log.createdAt)}</p>
                </div>
              </li>
            ))}
            {metrics.logs.length === 0 ? <p className="text-xs text-navy-400">No activity in this window.</p> : null}
          </ol>
          <div className="border-t border-navy-50 px-4 py-2.5">
            <Link to="/admin/logs" className="text-xs font-semibold text-brand-700 hover:underline">View full audit log</Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700"><Sparkles className="h-4 w-4" /></span>
          <div>
            <p className="text-lg font-semibold text-navy-900">{metrics.completionRate}%</p>
            <p className="text-[11px] text-navy-400">Development completion</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Award className="h-4 w-4" /></span>
          <div>
            <p className="text-lg font-semibold text-navy-900">{data!.certifications.length}</p>
            <p className="text-[11px] text-navy-400">Certification records</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><ClipboardCheck className="h-4 w-4" /></span>
          <div>
            <p className="text-lg font-semibold text-navy-900">{data!.validations.length}</p>
            <p className="text-[11px] text-navy-400">Validation runs</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-100 text-navy-700"><Activity className="h-4 w-4" /></span>
          <div>
            <p className="text-lg font-semibold text-navy-900">{data!.requests.filter((request) => request.status !== 'resolved' && request.status !== 'closed').length}</p>
            <p className="text-[11px] text-navy-400">Open support requests</p>
          </div>
        </Card>
      </div>

      <p className="text-xs text-navy-400">
        Most recent preference recorded {metrics.profilesWithPortfolio.some((entry) => entry.career) ? 'for the students above' : 'not yet'} · Dashboard generated {formatDate(new Date().toISOString())}.
      </p>
    </div>
  );
}
