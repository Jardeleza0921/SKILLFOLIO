import { useMemo, useState } from 'react';
import { BriefcaseBusiness, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { CareerRole } from '../../types';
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
  ProgressBar,
  Select,
  Spinner,
  Textarea,
  Toggle,
} from '../../components/ui';
import { PROFICIENCY_LEVELS } from '../../shared/constants';

interface RequirementDraft {
  domainId: string;
  weight: number;
  minLevel: number;
}

const blankForm = {
  title: '',
  code: '',
  description: '',
  responsibilities: '',
  technologies: '',
  recommendedCertifications: '',
  suggestedProjects: '',
  recommendations: '',
  isActive: true,
};

export default function AdminCareers() {
  const { data, loading, error, reload } = useAdminData();
  const { push } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CareerRole | null>(null);
  const [form, setForm] = useState(blankForm);
  const [requirements, setRequirements] = useState<RequirementDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<CareerRole | null>(null);

  const preferenceCounts = useMemo(() => {
    if (!data) return {};
    return Object.fromEntries(data.careers.map((career) => [career.id, data.preferences.filter((preference) => preference.careerId === career.id && preference.isCurrent).length]));
  }, [data]);

  if (loading || !data) return <Spinner label="Loading career knowledge base" />;
  if (error) return <EmptyState icon={BriefcaseBusiness} title="Could not load careers" description={error} />;

  const open = (career?: CareerRole) => {
    setEditing(career ?? null);
    setForm(
      career
        ? {
            title: career.title,
            code: career.code,
            description: career.description,
            responsibilities: career.responsibilities.join('\n'),
            technologies: career.technologies.join(', '),
            recommendedCertifications: career.recommendedCertifications.join(', '),
            suggestedProjects: career.suggestedProjects.join('\n'),
            recommendations: career.recommendations.join('\n'),
            isActive: career.isActive,
          }
        : blankForm,
    );
    setRequirements(
      career
        ? data.requirements.filter((requirement) => requirement.careerId === career.id).map((requirement) => ({
            domainId: requirement.domainId,
            weight: requirement.weight,
            minLevel: requirement.minLevel,
          }))
        : [{ domainId: data.domains[0]?.id ?? '', weight: 1, minLevel: 2 }],
    );
    setFormError(null);
    setModalOpen(true);
  };

  const lines = (value: string) => value.split('\n').map((entry) => entry.trim()).filter(Boolean);
  const list = (value: string) => value.split(',').map((entry) => entry.trim()).filter(Boolean);

  const save = async () => {
    setFormError(null);
    if (!form.title.trim() || !form.code.trim() || form.description.trim().length < 20) {
      setFormError('Title, code and a description of at least 20 characters are required.');
      return;
    }
    if (requirements.length === 0) {
      setFormError('Add at least one competency requirement.');
      return;
    }
    if (requirements.some((requirement) => !requirement.domainId)) {
      setFormError('Each requirement needs a competency domain.');
      return;
    }
    const totalWeight = requirements.reduce((total, requirement) => total + Number(requirement.weight), 0);
    if (Math.abs(totalWeight - 1) > 0.02) {
      setFormError(`Requirement weights must total 1.00 (currently ${totalWeight.toFixed(2)}).`);
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(),
        code: form.code.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        description: form.description.trim(),
        responsibilities: lines(form.responsibilities),
        technologies: list(form.technologies),
        recommendedCertifications: list(form.recommendedCertifications),
        suggestedProjects: lines(form.suggestedProjects),
        recommendations: lines(form.recommendations),
        isActive: form.isActive,
      };
      const saved = editing
        ? await dataAdapter.update('careerRoles', editing.id, payload)
        : await dataAdapter.create('careerRoles', payload as Partial<CareerRole>);

      for (const requirement of data.requirements.filter((entry) => entry.careerId === saved.id)) {
        await dataAdapter.remove('careerRequirements', requirement.id);
      }
      for (const requirement of requirements) {
        await dataAdapter.create('careerRequirements', {
          careerId: saved.id,
          domainId: requirement.domainId,
          weight: Number(requirement.weight),
          minLevel: Number(requirement.minLevel) as import('../../types').CompetencyLevel,
        });
      }
      await reload();
      push('Career profile and requirements saved.', 'success');
      setModalOpen(false);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (career: CareerRole, isActive: boolean) => {
    try {
      await dataAdapter.update('careerRoles', career.id, { isActive });
      await reload();
      push(isActive ? 'Career activated.' : 'Career hidden from students.', 'success');
    } catch (toggleError) {
      push(errorMessage(toggleError), 'error');
    }
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      for (const requirement of data.requirements.filter((entry) => entry.careerId === removing.id)) {
        await dataAdapter.remove('careerRequirements', requirement.id);
      }
      await dataAdapter.remove('careerRoles', removing.id);
      await reload();
      push('Career removed.', 'success');
      setRemoving(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career management"
        title="Career knowledge base"
        description="Each role defines weighted competency requirements, minimum levels and development resources. Validation weights remain configurable in Settings."
        actions={<Button icon={Plus} onClick={() => open()}>Add career role</Button>}
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Requirements</th>
                <th className="px-4 py-3 font-semibold">Weight total</th>
                <th className="px-4 py-3 font-semibold">Students</th>
                <th className="px-4 py-3 font-semibold">Visible</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.careers.map((career) => {
                const requirements = data.requirements.filter((requirement) => requirement.careerId === career.id);
                const total = requirements.reduce((sum, requirement) => sum + requirement.weight, 0);
                return (
                  <tr key={career.id} className="hover:bg-canvas-soft/40">
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-ink">{career.title}</p>
                      <p className="text-[11px] text-ink-subtle">{career.code}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {requirements.slice(0, 4).map((requirement) => (
                          <span key={requirement.id} className="rounded-full bg-canvas-soft px-2 py-0.5 text-[10px] text-ink-muted">
                            {data.domains.find((domain) => domain.id === requirement.domainId)?.code} {Math.round(requirement.weight * 100)}%
                          </span>
                        ))}
                        {requirements.length > 4 ? <span className="text-[10px] text-ink-subtle">+{requirements.length - 4}</span> : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-24">
                        <ProgressBar value={total * 100} tone={Math.abs(total - 1) < 0.02 ? 'teal' : 'amber'} className="h-1.5" />
                        <span className="text-[10px] text-ink-subtle">{total.toFixed(2)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{preferenceCounts[career.id] ?? 0}</td>
                    <td className="px-4 py-3"><Toggle label={`Toggle ${career.title}`} checked={career.isActive} onChange={(value) => void toggleActive(career, value)} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => open(career)} aria-label={`Edit ${career.title}`} />
                        <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemoving(career)} aria-label={`Delete ${career.title}`} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Alert tone="info">
        Weights are normalised by their total during matching, so a role with weights summing to 0.9 still works — but keeping the
        total at 1.00 makes contributions easier to explain to students.
      </Alert>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.title}` : 'Add career role'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={busy}>Cancel</Button>
            <Button loading={busy} onClick={() => void save()}>Save career</Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr]">
            <Field label="Role title" required><Input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></Field>
            <Field label="Code" required hint="URL-safe"><Input value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))} placeholder="data-engineer" /></Field>
          </div>
          <Field label="Description" required><Textarea rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Responsibilities" hint="one per line"><Textarea rows={3} value={form.responsibilities} onChange={(event) => setForm((current) => ({ ...current, responsibilities: event.target.value }))} /></Field>
            <Field label="Technologies" hint="comma separated"><Textarea rows={3} value={form.technologies} onChange={(event) => setForm((current) => ({ ...current, technologies: event.target.value }))} /></Field>
            <Field label="Recommended certifications" hint="comma separated"><Textarea rows={2} value={form.recommendedCertifications} onChange={(event) => setForm((current) => ({ ...current, recommendedCertifications: event.target.value }))} /></Field>
            <Field label="Suggested projects" hint="one per line"><Textarea rows={2} value={form.suggestedProjects} onChange={(event) => setForm((current) => ({ ...current, suggestedProjects: event.target.value }))} /></Field>
          </div>
          <Field label="Development recommendations" hint="one per line">
            <Textarea rows={2} value={form.recommendations} onChange={(event) => setForm((current) => ({ ...current, recommendations: event.target.value }))} />
          </Field>

          <div className="rounded-lg border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">Competency requirements</p>
                <p className="text-[11px] text-ink-subtle">Total weight {requirements.reduce((total, requirement) => total + Number(requirement.weight), 0).toFixed(2)} — must equal 1.00</p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={() => setRequirements((current) => [...current, { domainId: data.domains[0]?.id ?? '', weight: 0.1, minLevel: 2 }])}
              >
                Add requirement
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {requirements.map((requirement, index) => (
                <div key={index} className="grid gap-2 sm:grid-cols-[1.6fr_0.7fr_1fr_auto]">
                  <Select
                    value={requirement.domainId}
                    onChange={(event) => setRequirements((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, domainId: event.target.value } : entry))}
                  >
                    {data.domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.name}</option>)}
                  </Select>
                  <Input
                    type="number"
                    step="0.05"
                    min={0.05}
                    max={1}
                    value={requirement.weight}
                    onChange={(event) => setRequirements((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, weight: Number(event.target.value) } : entry))}
                    aria-label="Weight"
                  />
                  <Select
                    value={requirement.minLevel}
                    onChange={(event) => setRequirements((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, minLevel: Number(event.target.value) } : entry))}
                  >
                    {PROFICIENCY_LEVELS.filter((level) => level.level > 0).map((level) => <option key={level.level} value={level.level}>{level.label}</option>)}
                  </Select>
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600" onClick={() => setRequirements((current) => current.filter((_, entryIndex) => entryIndex !== index))} aria-label="Remove requirement" />
                </div>
              ))}
              {requirements.length === 0 ? <p className="text-xs text-ink-subtle">No requirements yet.</p> : null}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" className="h-4 w-4 rounded border-line-strong text-brand-600" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))} />
            Visible to students in career exploration
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete this career role?"
        message="The role and its requirements will be removed. Existing student preferences and validation history are retained but will reference a missing role, so deactivating is usually safer."
        confirmLabel="Delete role"
        danger
        loading={busy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      />

      <Card>
        <CardHeader title="Career validation configuration" description="Weights are stored as a system setting so they can be changed without code." />
        <div className="grid gap-3 p-5 text-xs text-ink-muted sm:grid-cols-5">
          {Object.entries((data.settings.find((setting) => setting.key === 'validation.weights')?.value as Record<string, number>) ?? {}).map(([key, value]) => (
            <div key={key} className="rounded-lg bg-canvas-soft p-3 text-center">
              <p className="text-lg font-semibold text-ink">{Math.round(Number(value) * 100)}%</p>
              <p className="capitalize text-ink-subtle">{key}</p>
            </div>
          ))}
        </div>
      </Card>

      <p className="flex items-center gap-1.5 text-xs text-ink-subtle"><Target className="h-3.5 w-3.5" /> Competency alignment always remains the dominant validation factor.</p>
    </div>
  );
}
