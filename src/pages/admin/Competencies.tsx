import { useMemo, useState } from 'react';
import { BadgeCheck, Database, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useAuth, errorMessage } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { dataAdapter } from '../../services';
import type { CompetencyDomain, CompetencySkill } from '../../types';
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
  Select,
  Spinner,
  Textarea,
} from '../../components/ui';
import { PROFICIENCY_LEVELS } from '../../shared/constants';

export default function AdminCompetencies() {
  const { data, loading, error, reload } = useAdminData();
  const { user } = useAuth();
  const { push } = useToast();
  const [domainOpen, setDomainOpen] = useState(false);
  const [editingDomain, setEditingDomain] = useState<CompetencyDomain | null>(null);
  const [domainForm, setDomainForm] = useState({ code: '', name: '', description: '', color: '#0c91f0' });
  const [skillOpen, setSkillOpen] = useState(false);
  const [skillDomain, setSkillDomain] = useState<CompetencyDomain | null>(null);
  const [skillForm, setSkillForm] = useState({ code: '', name: '', description: '' });
  const [removing, setRemoving] = useState<{ kind: 'domain' | 'skill'; id: string; label: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [verifyForm, setVerifyForm] = useState({ studentId: '', domainId: '', level: '2', note: '' });
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const domainUsage = useMemo(() => {
    if (!data) return {};
    return Object.fromEntries(
      data.domains.map((domain) => [
        domain.id,
        {
          skills: data.skills.filter((skill) => skill.domainId === domain.id).length,
          careers: data.requirements.filter((requirement) => requirement.domainId === domain.id).length,
          evidenced: data.competencies.filter((competency) => competency.domainId === domain.id && competency.computedLevel > 0).length,
        },
      ]),
    );
  }, [data]);

  if (loading || !data) return <Spinner label="Loading competency framework" />;
  if (error) return <EmptyState icon={Database} title="Could not load competencies" description={error} />;

  const openDomain = (domain?: CompetencyDomain) => {
    setEditingDomain(domain ?? null);
    setDomainForm(domain ? { code: domain.code, name: domain.name, description: domain.description, color: domain.color } : { code: '', name: '', description: '', color: '#0c91f0' });
    setFormError(null);
    setDomainOpen(true);
  };

  const saveDomain = async () => {
    setFormError(null);
    if (!domainForm.code.trim() || !domainForm.name.trim() || domainForm.description.trim().length < 20) {
      setFormError('A code, name and description of at least 20 characters are required.');
      return;
    }
    if (data.domains.some((domain) => domain.code.toLowerCase() === domainForm.code.trim().toLowerCase() && domain.id !== editingDomain?.id)) {
      setFormError('That domain code is already in use.');
      return;
    }
    setBusy(true);
    try {
      const payload = { ...domainForm, code: domainForm.code.trim().toUpperCase(), name: domainForm.name.trim(), description: domainForm.description.trim() };
      if (editingDomain) await dataAdapter.update('competencyDomains', editingDomain.id, payload);
      else await dataAdapter.create('competencyDomains', payload);
      await reload();
      push('Competency domain saved.', 'success');
      setDomainOpen(false);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const openSkill = (domain: CompetencyDomain) => {
    setSkillDomain(domain);
    setSkillForm({ code: '', name: '', description: '' });
    setFormError(null);
    setSkillOpen(true);
  };

  const saveSkill = async () => {
    setFormError(null);
    if (!skillDomain || !skillForm.code.trim() || !skillForm.name.trim()) {
      setFormError('Skill code and name are required.');
      return;
    }
    setBusy(true);
    try {
      await dataAdapter.create('competencySkills', {
        domainId: skillDomain.id,
        code: skillForm.code.trim().toUpperCase(),
        name: skillForm.name.trim(),
        description: skillForm.description.trim(),
      } as Partial<CompetencySkill>);
      await reload();
      push('Skill added to the domain.', 'success');
      setSkillOpen(false);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      if (removing.kind === 'domain') await dataAdapter.remove('competencyDomains', removing.id);
      else await dataAdapter.remove('competencySkills', removing.id);
      await reload();
      push('Record removed.', 'success');
      setRemoving(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setVerifyError(null);
    if (!verifyForm.studentId || !verifyForm.domainId || !verifyForm.note.trim()) {
      setVerifyError('Select a student and domain, and describe the evidence you reviewed.');
      return;
    }
    setBusy(true);
    try {
      await dataAdapter.runAction('competency.verify', {
        studentId: verifyForm.studentId,
        domainId: verifyForm.domainId,
        level: Number(verifyForm.level),
        note: verifyForm.note.trim(),
      });
      await reload();
      push('Verified competency evidence recorded.', 'success');
      setVerifyForm((current) => ({ ...current, note: '' }));
    } catch (verifyError) {
      setVerifyError(errorMessage(verifyError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Competency management"
        title="Competency framework"
        description="Domains and skills define what PROFUMES measures. Evidence categories remain separate: self-declared, assessment, project, certification and verified."
        actions={<Button icon={Plus} onClick={() => openDomain()}>Add domain</Button>}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.domains.map((domain) => {
          const usage = domainUsage[domain.id];
          const skills = data.skills.filter((skill) => skill.domainId === domain.id);
          return (
            <Card key={domain.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg text-white" style={{ background: domain.color }}>
                  <Database className="h-4 w-4" />
                </span>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openDomain(domain)} aria-label={`Edit ${domain.name}`} />
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemoving({ kind: 'domain', id: domain.id, label: domain.name })} aria-label={`Delete ${domain.name}`} />
                </div>
              </div>
              <h2 className="mt-2 font-display text-sm font-semibold text-ink">{domain.name}</h2>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">{domain.description}</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-ink-muted">
                <Badge tone="neutral">{domain.code}</Badge>
                <Badge tone="brand">{usage.skills} skills</Badge>
                <Badge tone="neutral">{usage.careers} career maps</Badge>
                <Badge tone="success">{usage.evidenced} evidenced</Badge>
              </div>
              <div className="mt-3 space-y-1">
                {skills.length === 0 ? <p className="text-[11px] text-ink-subtle">No skills listed.</p> : skills.map((skill) => (
                  <div key={skill.id} className="flex items-center justify-between gap-2 rounded bg-canvas-soft/60 px-2 py-1 text-[11px]">
                    <span className="text-ink-muted"><span className="font-semibold text-ink-subtle">{skill.code}</span> {skill.name}</span>
                    <button type="button" className="text-ink-subtle hover:text-rose-600" onClick={() => setRemoving({ kind: 'skill', id: skill.id, label: skill.name })} aria-label={`Delete ${skill.name}`}>×</button>
                  </div>
                ))}
              </div>
              <Button size="sm" variant="ghost" icon={Plus} className="mt-2" onClick={() => openSkill(domain)}>Add skill</Button>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Verify practical evidence" description="Administrator verification can raise a domain level. The note is stored as audit evidence." />
          <div className="space-y-3 p-5">
            {verifyError ? <Alert tone="danger">{verifyError}</Alert> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Student" required>
                <Select value={verifyForm.studentId} onChange={(event) => setVerifyForm((current) => ({ ...current, studentId: event.target.value }))}>
                  <option value="">Select a student</option>
                  {data.profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.firstName} {profile.lastName}</option>)}
                </Select>
              </Field>
              <Field label="Domain" required>
                <Select value={verifyForm.domainId} onChange={(event) => setVerifyForm((current) => ({ ...current, domainId: event.target.value }))}>
                  <option value="">Select a domain</option>
                  {data.domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.name}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Verified level" required>
              <Select value={verifyForm.level} onChange={(event) => setVerifyForm((current) => ({ ...current, level: event.target.value }))}>
                {PROFICIENCY_LEVELS.map((level) => <option key={level.level} value={level.level}>{level.label}</option>)}
              </Select>
            </Field>
            <Field label="Evidence reviewed" required>
              <Textarea rows={3} value={verifyForm.note} onChange={(event) => setVerifyForm((current) => ({ ...current, note: event.target.value }))} placeholder="e.g. Reviewed 40 helpdesk tickets and the practicum supervisor's evaluation." />
            </Field>
            <div className="flex justify-end">
              <Button icon={ShieldCheck} loading={busy} onClick={() => void verify()}>Record verification</Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="How levels are computed" />
          <div className="space-y-2 p-5 text-xs leading-relaxed text-ink-muted">
            <p className="rounded-lg bg-canvas-soft p-3"><strong className="text-ink">Self-declared</strong> is displayed but never raises the computed level.</p>
            <p className="rounded-lg bg-canvas-soft p-3"><strong className="text-ink">Assessment</strong> maps the objective domain percentage through the published thresholds.</p>
            <p className="rounded-lg bg-canvas-soft p-3"><strong className="text-ink">Projects</strong> support Developing (1 project) or Proficient (2+ completed projects).</p>
            <p className="rounded-lg bg-canvas-soft p-3"><strong className="text-ink">Certifications</strong> support Developing when pending, Proficient when verified.</p>
            <p className="rounded-lg bg-teal-50 p-3 text-teal-800"><strong>Computed level</strong> is the strongest supported evidence category per domain, not an average of claims.</p>
          </div>
        </Card>
      </div>

      <Modal open={domainOpen} onClose={() => setDomainOpen(false)} title={editingDomain ? 'Edit domain' : 'Add competency domain'} footer={<><Button variant="secondary" onClick={() => setDomainOpen(false)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void saveDomain()}>Save domain</Button></>}>
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-[0.7fr_1.3fr]">
            <Field label="Code" required><Input value={domainForm.code} onChange={(event) => setDomainForm((current) => ({ ...current, code: event.target.value }))} placeholder="AI" /></Field>
            <Field label="Name" required><Input value={domainForm.name} onChange={(event) => setDomainForm((current) => ({ ...current, name: event.target.value }))} placeholder="Artificial Intelligence" /></Field>
          </div>
          <Field label="Description" required><Textarea rows={3} value={domainForm.description} onChange={(event) => setDomainForm((current) => ({ ...current, description: event.target.value }))} /></Field>
          <Field label="Chart colour"><Input type="color" value={domainForm.color} onChange={(event) => setDomainForm((current) => ({ ...current, color: event.target.value }))} className="h-10 w-24 p-1" /></Field>
        </div>
      </Modal>

      <Modal open={skillOpen} onClose={() => setSkillOpen(false)} title={`Add skill to ${skillDomain?.name ?? ''}`} footer={<><Button variant="secondary" onClick={() => setSkillOpen(false)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={() => void saveSkill()}>Add skill</Button></>}>
        <div className="space-y-4">
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-[0.7fr_1.3fr]">
            <Field label="Code" required><Input value={skillForm.code} onChange={(event) => setSkillForm((current) => ({ ...current, code: event.target.value }))} placeholder="SE-04" /></Field>
            <Field label="Name" required><Input value={skillForm.name} onChange={(event) => setSkillForm((current) => ({ ...current, name: event.target.value }))} /></Field>
          </div>
          <Field label="Description"><Textarea rows={2} value={skillForm.description} onChange={(event) => setSkillForm((current) => ({ ...current, description: event.target.value }))} /></Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Delete ${removing?.kind ?? 'record'}?`}
        message={`${removing?.label ?? ''} will be removed. Career mappings that reference this domain will lose that requirement, so update career requirements afterwards.`}
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      />

      <Alert tone="info">
        Deleting a domain does not delete student evidence rows. Reassign or remove those records deliberately before removing a
        domain that students already use.
      </Alert>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Domains', value: data.domains.length },
          { label: 'Skills', value: data.skills.length },
          { label: 'Evidence records', value: data.competencies.filter((competency) => competency.verifiedLevel > 0).length },
        ].map((stat) => (
          <Card key={stat.label} className="flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-canvas-soft text-ink-muted"><BadgeCheck className="h-4 w-4" /></span>
            <div><p className="text-lg font-semibold text-ink">{stat.value}</p><p className="text-[11px] text-ink-subtle">{stat.label}</p></div>
          </Card>
        ))}
      </div>

      <p className="text-xs text-ink-subtle">Signed in as {user?.name}. Framework changes are recorded in the administrative activity log.</p>
    </div>
  );
}
