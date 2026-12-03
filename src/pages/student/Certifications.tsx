import { useMemo, useRef, useState } from 'react';
import { Award, BadgeCheck, FileUp, Paperclip, Plus, ShieldAlert, ShieldCheck, Trash2, Trophy } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { Achievement, Certification } from '../../types';
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Spinner,
  Tabs,
  Textarea,
} from '../../components/ui';
import { formatDate } from '../../lib/utils';

type TabKey = 'certifications' | 'achievements';

const blankCert = {
  name: '',
  issuer: '',
  issueDate: '',
  expirationDate: '',
  reference: '',
  category: 'certification' as Certification['category'],
  domainIds: [] as string[],
  fileUrl: '',
};

const blankAchievement = {
  title: '',
  organization: '',
  date: '',
  category: 'award' as Achievement['category'],
  description: '',
};

export default function StudentCertifications() {
  const { data, loading, refresh } = useWorkspace();
  const { push } = useToast();
  const [tab, setTab] = useState<TabKey>('certifications');
  const [certOpen, setCertOpen] = useState(false);
  const [achOpen, setAchOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<Certification | null>(null);
  const [editingAch, setEditingAch] = useState<Achievement | null>(null);
  const [certForm, setCertForm] = useState(blankCert);
  const [achForm, setAchForm] = useState(blankAchievement);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removingCert, setRemovingCert] = useState<Certification | null>(null);
  const [removingAch, setRemovingAch] = useState<Achievement | null>(null);
  const [removingBusy, setRemovingBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    if (!data) return { verified: 0, pending: 0, rejected: 0, expired: 0 };
    return {
      verified: data.certifications.filter((entry) => entry.status === 'verified').length,
      pending: data.certifications.filter((entry) => entry.status === 'pending').length,
      rejected: data.certifications.filter((entry) => entry.status === 'rejected').length,
      expired: data.certifications.filter((entry) => entry.status === 'expired').length,
    };
  }, [data]);

  if (loading || !data) return <Spinner label="Loading certifications" />;

  const openCert = (certification?: Certification) => {
    setEditingCert(certification ?? null);
    setCertForm(
      certification
        ? {
            name: certification.name,
            issuer: certification.issuer,
            issueDate: certification.issueDate,
            expirationDate: certification.expirationDate ?? '',
            reference: certification.reference ?? '',
            category: certification.category,
            domainIds: certification.domainIds ?? [],
            fileUrl: certification.fileUrl ?? '',
          }
        : blankCert,
    );
    setError(null);
    setCertOpen(true);
  };

  const openAch = (achievement?: Achievement) => {
    setEditingAch(achievement ?? null);
    setAchForm(
      achievement
        ? {
            title: achievement.title,
            organization: achievement.organization,
            date: achievement.date,
            category: achievement.category,
            description: achievement.description,
          }
        : blankAchievement,
    );
    setError(null);
    setAchOpen(true);
  };

  const upload = async (file: File | undefined) => {
    if (!file || !dataAdapter.uploadFile) return;
    setUploading(true);
    try {
      const result = await dataAdapter.uploadFile(file);
      setCertForm((current) => ({ ...current, fileUrl: result.url }));
      push('Evidence file attached.', 'success');
    } catch (uploadError) {
      push(errorMessage(uploadError), 'error');
    } finally {
      setUploading(false);
    }
  };

  const saveCert = async () => {
    setError(null);
    if (!certForm.name.trim() || !certForm.issuer.trim() || !certForm.issueDate) {
      setError('Name, issuing organisation and issue date are required.');
      return;
    }
    if (certForm.expirationDate && certForm.expirationDate < certForm.issueDate) {
      setError('Expiration date cannot be earlier than the issue date.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        studentId: data.profile?.id,
        name: certForm.name.trim(),
        issuer: certForm.issuer.trim(),
        issueDate: certForm.issueDate,
        expirationDate: certForm.expirationDate || null,
        reference: certForm.reference.trim() || null,
        category: certForm.category,
        domainIds: certForm.domainIds,
        fileUrl: certForm.fileUrl || null,
        status: 'pending' as const,
      };
      if (editingCert) {
        await dataAdapter.update('certifications', editingCert.id, payload);
        push('Certification updated and returned to pending review.', 'success');
      } else {
        await dataAdapter.create('certifications', { ...payload, createdAt: new Date().toISOString() });
        push('Certification submitted for verification.', 'success');
      }
      await refresh();
      setCertOpen(false);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const saveAchievement = async () => {
    setError(null);
    if (!achForm.title.trim() || !achForm.organization.trim() || !achForm.date) {
      setError('Title, organisation and date are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        studentId: data.profile?.id,
        title: achForm.title.trim(),
        organization: achForm.organization.trim(),
        date: achForm.date,
        category: achForm.category,
        description: achForm.description.trim(),
      };
      if (editingAch) {
        await dataAdapter.update('achievements', editingAch.id, payload);
        push('Achievement updated.', 'success');
      } else {
        await dataAdapter.create('achievements', payload);
        push('Achievement recorded.', 'success');
      }
      await refresh();
      setAchOpen(false);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const removeCert = async () => {
    if (!removingCert) return;
    setRemovingBusy(true);
    try {
      await dataAdapter.remove('certifications', removingCert.id);
      await refresh();
      push('Certification removed.', 'success');
      setRemovingCert(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setRemovingBusy(false);
    }
  };

  const removeAchievement = async () => {
    if (!removingAch) return;
    setRemovingBusy(true);
    try {
      await dataAdapter.remove('achievements', removingAch.id);
      await refresh();
      push('Achievement removed.', 'success');
      setRemovingAch(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setRemovingBusy(false);
    }
  };

  const statusTone = (status: Certification['status']) =>
    status === 'verified' ? 'success' : status === 'pending' ? 'warning' : status === 'rejected' ? 'danger' : 'neutral';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portfolio evidence"
        title="Certifications & achievements"
        description="Uploaded certificates are never treated as verified automatically. An administrator reviews the evidence and records a decision."
        actions={
          <Button icon={Plus} onClick={() => (tab === 'certifications' ? openCert() : openAch())}>
            {tab === 'certifications' ? 'Add certification' : 'Add achievement'}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Verified', value: stats.verified, icon: ShieldCheck, tone: 'text-teal-700 bg-teal-50' },
          { label: 'Pending review', value: stats.pending, icon: ShieldAlert, tone: 'text-amber-700 bg-amber-50' },
          { label: 'Rejected', value: stats.rejected, icon: ShieldAlert, tone: 'text-rose-700 bg-rose-50' },
          { label: 'Achievements', value: data.achievements.length, icon: Trophy, tone: 'text-brand-700 bg-brand-50' },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-4">
            <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.tone}`}>
              <item.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-xl font-semibold text-ink">{item.value}</p>
              <p className="text-xs text-ink-subtle">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Tabs active={tab} onChange={setTab} tabs={[{ key: 'certifications', label: 'Certifications', count: data.certifications.length }, { key: 'achievements', label: 'Achievements', count: data.achievements.length }]} />

      {tab === 'certifications' ? (
        data.certifications.length === 0 ? (
          <Card className="p-5">
            <EmptyState icon={Award} title="No certifications yet" description="Add a certification, course or training record and attach the evidence for review." action={<Button size="sm" icon={Plus} onClick={() => openCert()}>Add certification</Button>} />
          </Card>
        ) : (
          <div className="space-y-3">
            {[...data.certifications].sort((a, b) => (a.issueDate < b.issueDate ? 1 : -1)).map((certification) => (
              <Card key={certification.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={statusTone(certification.status)}>{certification.status}</Badge>
                      <Badge tone="neutral">{certification.category}</Badge>
                      {certification.fileUrl ? (
                        <a href={certification.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-700 hover:underline">
                          <Paperclip className="h-3 w-3" /> Attachment
                        </a>
                      ) : null}
                    </div>
                    <h2 className="mt-2 font-display text-base font-semibold text-ink">{certification.name}</h2>
                    <p className="text-sm text-ink-muted">{certification.issuer}</p>
                    <p className="mt-1 text-xs text-ink-subtle">
                      Issued {formatDate(certification.issueDate)}
                      {certification.expirationDate ? ` · Expires ${formatDate(certification.expirationDate)}` : ' · No expiration'}
                      {certification.reference ? ` · Ref ${certification.reference}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => openCert(certification)}>Edit</Button>
                    <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemovingCert(certification)} aria-label="Delete certification" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(certification.domainIds ?? []).map((domainId) => {
                    const domain = data.domains.find((entry) => entry.id === domainId);
                    return domain ? <span key={domainId} className="rounded-full bg-canvas-soft px-2 py-0.5 text-[11px] font-medium text-ink-muted">{domain.name}</span> : null;
                  })}
                </div>
                {certification.reviewNotes ? (
                  <p className={`mt-3 rounded-lg px-3 py-2 text-xs leading-relaxed ${certification.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-canvas-soft text-ink-muted'}`}>
                    <span className="font-semibold">Reviewer note:</span> {certification.reviewNotes}
                  </p>
                ) : null}
                {certification.status === 'pending' ? (
                  <div className="mt-3">
                    <ProgressBar value={35} tone="amber" className="h-1" />
                    <p className="mt-1 text-[11px] text-ink-subtle">Awaiting administrator verification. It will not count as verified evidence until reviewed.</p>
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )
      ) : data.achievements.length === 0 ? (
        <Card className="p-5">
          <EmptyState icon={Trophy} title="No achievements recorded" description="Awards, competitions, seminars and recognitions appear here." action={<Button size="sm" icon={Plus} onClick={() => openAch()}>Add achievement</Button>} />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {[...data.achievements].sort((a, b) => (a.date < b.date ? 1 : -1)).map((achievement) => (
            <Card key={achievement.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <Badge tone="brand">{achievement.category}</Badge>
                <div className="flex">
                  <Button size="sm" variant="ghost" onClick={() => openAch(achievement)}>Edit</Button>
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemovingAch(achievement)} aria-label="Delete achievement" />
                </div>
              </div>
              <h2 className="mt-2 font-display text-sm font-semibold text-ink">{achievement.title}</h2>
              <p className="text-xs text-ink-muted">{achievement.organization} · {formatDate(achievement.date)}</p>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">{achievement.description}</p>
            </Card>
          ))}
        </div>
      )}

      <Alert tone="info" title="Verification matters">
        A pending or rejected record still appears on your private record and is labelled honestly. Only verified certifications
        are ever shown on a public portfolio, and only verified evidence raises a certification-supported competency level.
      </Alert>

      <Modal
        open={certOpen}
        onClose={() => setCertOpen(false)}
        title={editingCert ? 'Edit certification' : 'Add a certification'}
        description="Attach a PDF or image of the certificate if you have one. Editing a verified record returns it to review."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCertOpen(false)} disabled={saving}>Cancel</Button>
            <Button loading={saving} onClick={() => void saveCert()}>{editingCert ? 'Save changes' : 'Submit for review'}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label="Certification name" required>
            <Input value={certForm.name} onChange={(event) => setCertForm((current) => ({ ...current, name: event.target.value }))} placeholder="Responsive Web Design" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Issuing organisation" required>
              <Input value={certForm.issuer} onChange={(event) => setCertForm((current) => ({ ...current, issuer: event.target.value }))} placeholder="freeCodeCamp" />
            </Field>
            <Field label="Type" required>
              <Select value={certForm.category} onChange={(event) => setCertForm((current) => ({ ...current, category: event.target.value as Certification['category'] }))}>
                <option value="certification">Certification</option>
                <option value="course">Online course</option>
                <option value="workshop">Workshop</option>
                <option value="seminar">Seminar</option>
                <option value="training">Training program</option>
              </Select>
            </Field>
            <Field label="Issue date" required>
              <Input type="date" value={certForm.issueDate} onChange={(event) => setCertForm((current) => ({ ...current, issueDate: event.target.value }))} />
            </Field>
            <Field label="Expiration date" hint="leave blank if none">
              <Input type="date" value={certForm.expirationDate} onChange={(event) => setCertForm((current) => ({ ...current, expirationDate: event.target.value }))} />
            </Field>
          </div>
          <Field label="Certificate reference number">
            <Input value={certForm.reference} onChange={(event) => setCertForm((current) => ({ ...current, reference: event.target.value }))} placeholder="Optional verification reference" />
          </Field>
          <Field label="Competency domains supported">
            <div className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-2">
              {data.domains.map((domain) => (
                <label key={domain.id} className="flex items-center gap-2 text-xs text-ink-muted">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-line-strong text-brand-600 focus:ring-brand-500"
                    checked={certForm.domainIds.includes(domain.id)}
                    onChange={(event) =>
                      setCertForm((current) => ({
                        ...current,
                        domainIds: event.target.checked
                          ? [...current.domainIds, domain.id]
                          : current.domainIds.filter((id) => id !== domain.id),
                      }))
                    }
                  />
                  {domain.name}
                </label>
              ))}
            </div>
          </Field>
          <div className="rounded-lg border border-dashed border-line-strong p-3">
            <p className="text-xs font-semibold text-ink-soft">Certificate attachment</p>
            <p className="mt-0.5 text-[11px] text-ink-subtle">PDF, PNG, JPEG or WebP. {dataAdapter.mode === 'static' ? 'Static demo limit: 1.5 MB, stored in this browser.' : 'Server limit: 3 MB, stored outside the database.'}</p>
            <input ref={fileRef} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" icon={FileUp} loading={uploading} onClick={() => fileRef.current?.click()}>Choose file</Button>
              {certForm.fileUrl ? (
                <span className="inline-flex items-center gap-1 text-xs text-teal-700"><BadgeCheck className="h-3.5 w-3.5" /> File attached</span>
              ) : (
                <span className="text-xs text-ink-subtle">No file attached</span>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={achOpen}
        onClose={() => setAchOpen(false)}
        title={editingAch ? 'Edit achievement' : 'Add an achievement'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAchOpen(false)} disabled={saving}>Cancel</Button>
            <Button loading={saving} onClick={() => void saveAchievement()}>{editingAch ? 'Save changes' : 'Add achievement'}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label="Title" required>
            <Input value={achForm.title} onChange={(event) => setAchForm((current) => ({ ...current, title: event.target.value }))} placeholder="2nd Place — Campus Hackathon" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Organisation" required>
              <Input value={achForm.organization} onChange={(event) => setAchForm((current) => ({ ...current, organization: event.target.value }))} />
            </Field>
            <Field label="Date" required>
              <Input type="date" value={achForm.date} onChange={(event) => setAchForm((current) => ({ ...current, date: event.target.value }))} />
            </Field>
          </div>
          <Field label="Category" required>
            <Select value={achForm.category} onChange={(event) => setAchForm((current) => ({ ...current, category: event.target.value as Achievement['category'] }))}>
              <option value="award">Academic award</option>
              <option value="competition">Competition</option>
              <option value="recognition">Recognition</option>
              <option value="other">Other achievement</option>
            </Select>
          </Field>
          <Field label="Description">
            <Textarea rows={3} value={achForm.description} onChange={(event) => setAchForm((current) => ({ ...current, description: event.target.value }))} placeholder="What did you do and what was the result?" />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removingCert)}
        title="Delete this certification?"
        message="The certification, its attachment link and its supporting evidence record will be removed."
        confirmLabel="Delete certification"
        danger
        loading={removingBusy}
        onConfirm={() => void removeCert()}
        onCancel={() => setRemovingCert(null)}
      />
      <ConfirmDialog
        open={Boolean(removingAch)}
        title="Delete this achievement?"
        message="This achievement will be removed from your record and portfolio."
        confirmLabel="Delete achievement"
        danger
        loading={removingBusy}
        onConfirm={() => void removeAchievement()}
        onCancel={() => setRemovingAch(null)}
      />
    </div>
  );
}
