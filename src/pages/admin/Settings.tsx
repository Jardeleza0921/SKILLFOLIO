import { useEffect, useMemo, useState } from 'react';
import { Database, KeyRound, MonitorCog, Save, Scale, ShieldCheck, Wrench } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import { ALGORITHM_VERSIONS, DEFAULT_VALIDATION_WEIGHTS } from '../../shared/constants';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  ProgressBar,
  Spinner,
  Toggle,
} from '../../components/ui';
import type { SystemSetting } from '../../types';
import { formatDate } from '../../lib/utils';

const weightKeys: { key: keyof typeof DEFAULT_VALIDATION_WEIGHTS; label: string }[] = [
  { key: 'competency', label: 'Competency alignment' },
  { key: 'academic', label: 'Academic support' },
  { key: 'projects', label: 'Practical evidence' },
  { key: 'certifications', label: 'Certification evidence' },
  { key: 'interests', label: 'Stated interest' },
];

export default function AdminSettings() {
  const { data, loading, error, reload } = useAdminData();
  const { runtime, user } = useAuth();
  const { push } = useToast();
  const [weights, setWeights] = useState({ ...DEFAULT_VALIDATION_WEIGHTS });
  const [portfolioVerification, setPortfolioVerification] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const weightSetting = useMemo(() => data?.settings.find((setting) => setting.key === 'validation.weights'), [data]);
  const portfolioSetting = useMemo(() => data?.settings.find((setting) => setting.key === 'portfolio.requireVerification'), [data]);

  useEffect(() => {
    if (!data) return;
    setWeights({ ...DEFAULT_VALIDATION_WEIGHTS, ...((weightSetting?.value as Record<string, number>) ?? {}) });
    setPortfolioVerification(Boolean(portfolioSetting?.value ?? true));
  }, [data, weightSetting, portfolioSetting]);

  if (loading || !data) return <Spinner label="Loading system settings" />;
  if (error) return <EmptyState icon={Wrench} title="Could not load settings" description={error} />;

  const total = Object.values(weights).reduce((sum, value) => sum + Number(value), 0);

  const saveWeights = async () => {
    setFormError(null);
    if (Math.abs(total - 1) > 0.01) {
      setFormError(`Weights must total 1.00 (currently ${total.toFixed(2)}). Competency alignment should stay the largest factor.`);
      return;
    }
    if (weights.competency < 0.5) {
      setFormError('Competency alignment must remain at least 50% of the validation score.');
      return;
    }
    setBusy(true);
    try {
      const payload = { value: weights, updatedBy: user?.id ?? null, updatedAt: new Date().toISOString() };
      if (weightSetting) await dataAdapter.update('systemSettings', weightSetting.id, payload);
      else await dataAdapter.create('systemSettings', { key: 'validation.weights', ...payload } as Partial<SystemSetting>);
      await reload();
      push('Validation weights saved. New validation runs use these weights.', 'success');
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const savePortfolioSetting = async (value: boolean) => {
    setPortfolioVerification(value);
    setBusy(true);
    try {
      const payload = { value, updatedBy: user?.id ?? null, updatedAt: new Date().toISOString() };
      if (portfolioSetting) await dataAdapter.update('systemSettings', portfolioSetting.id, payload);
      else await dataAdapter.create('systemSettings', { key: 'portfolio.requireVerification', ...payload } as Partial<SystemSetting>);
      await reload();
      push('Portfolio setting saved.', 'success');
    } catch (saveError) {
      push(errorMessage(saveError), 'error');
      setPortfolioVerification(!value);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System configuration"
        title="Settings & deployment"
        description="Configuration that changes scoring or student experience is stored as versioned system settings and audited."
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Career validation weights" description="Competency alignment must remain the dominant factor (minimum 50%)." action={<Badge tone={Math.abs(total - 1) <= 0.01 ? 'success' : 'warning'}>Total {(total * 100).toFixed(0)}%</Badge>} />
          <div className="space-y-4 p-5">
            {formError ? <Alert tone="danger">{formError}</Alert> : null}
            {weightKeys.map((entry) => (
              <div key={entry.key}>
                <div className="flex items-center justify-between text-xs font-medium text-navy-700">
                  <span>{entry.label}</span>
                  <span>{Math.round(Number(weights[entry.key]) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  value={Math.round(Number(weights[entry.key]) * 100)}
                  onChange={(event) => setWeights((current) => ({ ...current, [entry.key]: Number(event.target.value) / 100 }))}
                  className="mt-1.5 w-full accent-teal-600"
                  aria-label={entry.label}
                />
              </div>
            ))}
            <ProgressBar value={Math.min(100, total * 100)} tone={Math.abs(total - 1) <= 0.01 ? 'teal' : 'amber'} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-navy-400">Defaults: competency 60%, academic 15%, projects 10%, certifications 10%, interests 5%.</p>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setWeights({ ...DEFAULT_VALIDATION_WEIGHTS })}>Reset defaults</Button>
                <Button size="sm" icon={Save} loading={busy} onClick={() => void saveWeights()}>Save weights</Button>
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Portfolio policy" />
            <div className="flex items-start justify-between gap-3 p-5">
              <div>
                <p className="text-xs font-semibold text-navy-800">Require verification for evidence</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-navy-500">
                  When enabled, only verified certifications and administrator-verified evidence are presented as verified.
                  Pending evidence remains clearly labelled.
                </p>
              </div>
              <Toggle label="Require verification" checked={portfolioVerification} onChange={(value) => void savePortfolioSetting(value)} disabled={busy} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Administrator provisioning" />
            <div className="space-y-2 p-5 text-xs leading-relaxed text-navy-600">
              <p className="flex items-center gap-1.5 font-semibold text-navy-800"><KeyRound className="h-3.5 w-3.5 text-brand-600" /> Secure setup only</p>
              <p>Administrators are created from the server, never by public registration:</p>
              <pre className="overflow-x-auto rounded-lg bg-navy-950 px-3 py-2 text-[11px] text-teal-200">npm run provision:admin -- --email admin@school.edu --name "Registrar"</pre>
              <p className="text-[11px] text-navy-400">A strong temporary password is generated and printed once. Passwords are stored as salted scrypt hashes.</p>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Runtime information" />
          <div className="space-y-3 p-5 text-xs">
            {[
              { label: 'Data mode', value: runtime?.mode ?? 'unknown', icon: runtime?.mode === 'server' ? Database : MonitorCog },
              { label: 'Storage', value: runtime?.storageLabel ?? '—', icon: Database },
              { label: 'Demo mode', value: runtime?.demoMode ? 'enabled' : 'disabled', icon: ShieldCheck },
              { label: 'Public portfolio links', value: runtime?.publicPortfolioSupported ? 'supported' : 'not supported', icon: ShieldCheck },
              { label: 'Signed in as', value: `${user?.name} (${user?.role})`, icon: ShieldCheck },
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3 rounded-lg border border-navy-100 px-3 py-2">
                <span className="flex items-center gap-1.5 text-navy-500"><row.icon className="h-3.5 w-3.5" /> {row.label}</span>
                <span className="text-right font-medium capitalize text-navy-800">{row.value}</span>
              </div>
            ))}
            {runtime?.mode === 'static' ? (
              <Alert tone="warning">
                Static demo mode uses browser local storage. Administrator actions are local to this browser and are not a
                substitute for server-side authorisation.
              </Alert>
            ) : (
              <Alert tone="info">
                Server mode enforces authorisation on every request. Sessions are stored server-side and revoked on sign-out or
                account suspension.
              </Alert>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Algorithm versions" description="Results record the version used, so historical results stay reproducible." />
          <div className="divide-y divide-navy-50">
            {Object.entries(ALGORITHM_VERSIONS).map(([key, version]) => (
              <div key={key} className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="capitalize text-navy-600">{key.replace(/([A-Z])/g, ' $1')}</span>
                <span className="font-mono text-[11px] text-navy-500">{version}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-navy-50 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[11px] text-navy-400"><Scale className="h-3.5 w-3.5" /> Active grading scale: {data.scales.find((scale) => scale.isActive)?.name ?? 'none'}</p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="System settings records" description="Stored configuration with last editor and timestamp." />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy-50/70 text-[11px] uppercase tracking-wide text-navy-400">
              <tr><th className="px-4 py-2.5 font-semibold">Key</th><th className="px-4 py-2.5 font-semibold">Value</th><th className="px-4 py-2.5 font-semibold">Updated</th><th className="px-4 py-2.5 font-semibold">Editor</th></tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {data.settings.map((setting) => (
                <tr key={setting.id}>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-navy-700">{setting.key}</td>
                  <td className="px-4 py-2.5 text-[11px] text-navy-500">{JSON.stringify(setting.value)}</td>
                  <td className="px-4 py-2.5 text-[11px] text-navy-400">{formatDate(setting.updatedAt)}</td>
                  <td className="px-4 py-2.5 text-[11px] text-navy-500">{data.users.find((entry) => entry.id === setting.updatedBy)?.name ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="text-xs text-navy-400">
        Portfolio completion thresholds, algorithm versions and grading rules are documented in <span className="font-mono">docs/algorithms.md</span>.
      </p>
    </div>
  );
}
