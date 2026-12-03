import { useMemo, useState } from 'react';
import { Briefcase, ExternalLink, Paperclip, Pencil, Plus, Trash2, Trophy } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { Achievement } from '../../types';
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
  SearchInput,
  Select,
  Spinner,
  Tabs,
  Textarea,
} from '../../components/ui';
import { ACHIEVEMENT_CATEGORIES } from '../../shared/constants';
import { formatDate } from '../../lib/utils';

type GroupFilter = 'all' | 'Awards' | 'Academic' | 'Experience' | 'Other';

const blankForm = {
  title: '',
  organization: '',
  date: new Date().toISOString().slice(0, 10),
  category: 'award' as Achievement['category'],
  description: '',
  link: '',
  fileUrl: '',
};

const categoryOf = (key: string) => ACHIEVEMENT_CATEGORIES.find((entry) => entry.key === key) ?? ACHIEVEMENT_CATEGORIES[ACHIEVEMENT_CATEGORIES.length - 1];

export default function StudentExperience() {
  const { data, loading, refresh } = useWorkspace();
  const { push } = useToast();
  const [group, setGroup] = useState<GroupFilter>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Achievement | null>(null);
  const [removingBusy, setRemovingBusy] = useState(false);

  const records = useMemo(() => {
    if (!data) return [];
    return data.achievements
      .filter((entry) => (group === 'all' ? true : categoryOf(entry.category).group === group))
      .filter((entry) =>
        search
          ? `${entry.title} ${entry.organization} ${entry.description}`.toLowerCase().includes(search.toLowerCase())
          : true,
      )
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [data, group, search]);

  if (loading || !data) return <Spinner label="Loading your experience record" />;

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (record: Achievement) => {
    setEditing(record);
    setForm({
      title: record.title,
      organization: record.organization,
      date: record.date,
      category: record.category,
      description: record.description,
      link: record.link ?? '',
      fileUrl: record.fileUrl ?? '',
    });
    setError(null);
    setModalOpen(true);
  };

  const uploadEvidence = async (file: File | undefined) => {
    if (!file || !dataAdapter.uploadFile) return;
    setUploading(true);
    try {
      const result = await dataAdapter.uploadFile(file);
      setForm((current) => ({ ...current, fileUrl: result.url }));
      push('Evidence attached. Save the record to apply it.', 'success');
    } catch (uploadError) {
      push(errorMessage(uploadError), 'error');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setError(null);
    if (!form.title.trim() || !form.organization.trim()) {
      setError('A title and the issuing organization are required.');
      return;
    }
    if (!form.date) {
      setError('Record the date of this achievement or experience.');
      return;
    }
    if (form.description.trim().length < 20) {
      setError('Describe the achievement in at least 20 characters so it can be understood on a resume.');
      return;
    }
    if (form.link && !/^https?:\/\//.test(form.link)) {
      setError('Links must start with http:// or https://');
      return;
    }
    const payload = {
      title: form.title.trim(),
      organization: form.organization.trim(),
      date: form.date,
      category: form.category,
      description: form.description.trim(),
      link: form.link.trim() || null,
      fileUrl: form.fileUrl || null,
    };
    setSaving(true);
    try {
      if (editing) {
        await dataAdapter.update('achievements', editing.id, payload);
        push('Record updated.', 'success');
      } else {
        await dataAdapter.create('achievements', { ...payload, studentId: data.profile?.id });
        push('Record added to your professional history.', 'success');
      }
      await refresh();
      setModalOpen(false);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setRemovingBusy(true);
    try {
      await dataAdapter.remove('achievements', removing.id);
      await refresh();
      push('Record removed.', 'success');
      setRemoving(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setRemovingBusy(false);
    }
  };

  const counts = ACHIEVEMENT_CATEGORIES.reduce<Record<string, number>>((totals, entry) => {
    totals[entry.group] = (totals[entry.group] ?? 0) + data.achievements.filter((record) => record.category === entry.key).length;
    return totals;
  }, {});

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Professional history"
        title="Experience, awards & activities"
        description="Internships, volunteer work, seminars, competitions and academic distinctions. These appear on your resume and on the portfolio sections you choose to publish."
        actions={<Button icon={Plus} onClick={openCreate}>Add record</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          active={group}
          onChange={setGroup}
          tabs={[
            { key: 'all', label: 'All', count: data.achievements.length },
            { key: 'Experience', label: 'Experience', count: counts.Experience ?? 0 },
            { key: 'Awards', label: 'Awards', count: counts.Awards ?? 0 },
            { key: 'Academic', label: 'Academic', count: counts.Academic ?? 0 },
            { key: 'Other', label: 'Other', count: counts.Other ?? 0 },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search your history" className="w-full sm:ml-auto sm:w-64" />
      </div>

      {records.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={Trophy}
            title="Nothing recorded in this view"
            description="Add an internship, competition, seminar or award. Real records are what make a resume credible."
            action={<Button size="sm" icon={Plus} onClick={openCreate}>Add your first record</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {records.map((record) => {
            const category = categoryOf(record.category);
            const isExperience = category.group === 'Experience';
            return (
              <Card key={record.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-canvas-soft text-brand-600 shadow-soft">
                      {isExperience ? <Briefcase className="h-4 w-4" aria-hidden /> : <Trophy className="h-4 w-4" aria-hidden />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={isExperience ? 'brand' : 'success'}>{category.label}</Badge>
                        <span className="text-xs text-ink-subtle">{formatDate(record.date)}</span>
                      </div>
                      <h2 className="mt-1.5 font-display text-base font-semibold text-ink">{record.title}</h2>
                      <p className="text-xs font-medium text-ink-muted">{record.organization}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(record)} aria-label={`Edit ${record.title}`} />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => setRemoving(record)}
                      aria-label={`Delete ${record.title}`}
                    />
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{record.description}</p>
                <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-3 text-xs">
                  {record.link ? (
                    <a href={record.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
                      <ExternalLink className="h-3.5 w-3.5" /> Reference link
                    </a>
                  ) : null}
                  {record.fileUrl ? (
                    <a href={record.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-ink">
                      <Paperclip className="h-3.5 w-3.5" /> Evidence file
                    </a>
                  ) : null}
                  <span className="ml-auto text-[11px] text-ink-subtle">Student-entered · not independently verified</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader title="How this is used" description="Records feed three places — nothing is invented for you." />
        <div className="grid gap-4 p-5 text-xs leading-relaxed text-ink-muted sm:grid-cols-3">
          <div>
            <p className="font-semibold text-ink">Resume builder</p>
            <p className="mt-1">Experience and awards are rendered into the experience section, newest first, with empty sections omitted.</p>
          </div>
          <div>
            <p className="font-semibold text-ink">Portfolio</p>
            <p className="mt-1">Only the records you publish appear on your portfolio page. Visibility is controlled per section.</p>
          </div>
          <div>
            <p className="font-semibold text-ink">Not competency evidence</p>
            <p className="mt-1">Self-entered experience does not raise a competency level. Only assessments, completed projects, credentials and administrator verification do.</p>
          </div>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit record' : 'Add experience or achievement'}
        description="Record only what actually happened. Dates and organizations are used verbatim on your resume."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button loading={saving} onClick={() => void save()}>{editing ? 'Save changes' : 'Add record'}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" required>
              <Input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Web Development Intern" />
            </Field>
            <Field label="Organization" required>
              <Input value={form.organization} onChange={(event) => setForm((current) => ({ ...current, organization: event.target.value }))} placeholder="Company, school or organizer" />
            </Field>
            <Field label="Category" required>
              <Select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as Achievement['category'] }))}>
                {ACHIEVEMENT_CATEGORIES.map((entry) => (
                  <option key={entry.key} value={entry.key}>{entry.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Date" required>
              <Input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} />
            </Field>
          </div>
          <Field label="Description" required hint="what you did and what resulted">
            <Textarea
              rows={4}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Built and tested reusable React components for the internal dashboard; reduced page load time by 30%."
            />
          </Field>
          <Field label="Reference link" hint="optional">
            <Input value={form.link} onChange={(event) => setForm((current) => ({ ...current, link: event.target.value }))} placeholder="https://…" />
          </Field>
          <div className="rounded-xl border border-line bg-canvas-soft/60 p-3">
            <p className="text-xs font-semibold text-ink">Supporting file</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-subtle">
              PDF or image evidence is stored with your record. An uploaded file is supporting material, not independent verification.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-canvas-soft">
                <Paperclip className="h-3.5 w-3.5" />
                {uploading ? 'Uploading…' : 'Attach file'}
                <input
                  type="file"
                  className="sr-only"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(event) => void uploadEvidence(event.target.files?.[0])}
                  disabled={uploading}
                />
              </label>
              {form.fileUrl ? (
                <span className="inline-flex items-center gap-2 text-[11px] text-ink-muted">
                  Attached
                  <button type="button" className="font-semibold text-rose-600 hover:underline" onClick={() => setForm((current) => ({ ...current, fileUrl: '' }))}>
                    remove
                  </button>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete this record?"
        message="It will be removed from your resume and portfolio immediately. This cannot be undone."
        confirmLabel="Delete record"
        danger
        loading={removingBusy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
