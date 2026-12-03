import { useMemo, useState } from 'react';
import { ExternalLink, FolderKanban, Github, Pencil, Plus, Trash2, Wrench } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { Project } from '../../types';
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
  SearchInput,
  Select,
  Spinner,
  Tabs,
  Textarea,
} from '../../components/ui';
import { formatDate } from '../../lib/utils';

type StatusFilter = 'all' | Project['status'];

const blankForm = {
  title: '',
  description: '',
  objectives: '',
  category: 'academic' as Project['category'],
  technologies: '',
  skills: '',
  domainIds: [] as string[],
  contribution: '',
  completionDate: '',
  status: 'in_progress' as Project['status'],
  githubUrl: '',
  liveUrl: '',
};

export default function StudentProjects() {
  const { data, loading, refresh } = useWorkspace();
  const { push } = useToast();
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Project | null>(null);
  const [removingBusy, setRemovingBusy] = useState(false);

  const projects = useMemo(() => {
    if (!data) return [];
    return data.projects
      .filter((project) => (filter === 'all' ? true : project.status === filter))
      .filter((project) =>
        search
          ? `${project.title} ${project.description} ${project.technologies.join(' ')}`.toLowerCase().includes(search.toLowerCase())
          : true,
      )
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [data, filter, search]);

  if (loading || !data) return <Spinner label="Loading projects" />;

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setForm({
      title: project.title,
      description: project.description,
      objectives: project.objectives,
      category: project.category,
      technologies: project.technologies.join(', '),
      skills: project.skills.join(', '),
      domainIds: project.domainIds ?? [],
      contribution: project.contribution,
      completionDate: project.completionDate ?? '',
      status: project.status,
      githubUrl: project.githubUrl ?? '',
      liveUrl: project.liveUrl ?? '',
    });
    setError(null);
    setModalOpen(true);
  };

  const save = async () => {
    setError(null);
    if (!form.title.trim() || form.description.trim().length < 30) {
      setError('Add a title and a description of at least 30 characters.');
      return;
    }
    if (form.contribution.trim().length < 20) {
      setError('Describe your own contribution (at least 20 characters). Group work must not be claimed wholesale.');
      return;
    }
    if (form.status === 'completed' && !form.completionDate) {
      setError('Completed projects need a completion date.');
      return;
    }
    if (form.githubUrl && !/^https?:\/\//.test(form.githubUrl)) {
      setError('Repository links must start with http:// or https://');
      return;
    }
    if (form.liveUrl && !/^https?:\/\//.test(form.liveUrl)) {
      setError('Live links must start with http:// or https://');
      return;
    }
    const payload = {
      studentId: data.profile?.id,
      title: form.title.trim(),
      description: form.description.trim(),
      objectives: form.objectives.trim(),
      category: form.category,
      technologies: form.technologies.split(',').map((entry) => entry.trim()).filter(Boolean),
      skills: form.skills.split(',').map((entry) => entry.trim()).filter(Boolean),
      domainIds: form.domainIds,
      contribution: form.contribution.trim(),
      completionDate: form.completionDate || null,
      status: form.status,
      githubUrl: form.githubUrl.trim() || null,
      liveUrl: form.liveUrl.trim() || null,
      screenshots: editing?.screenshots ?? [],
    };
    setSaving(true);
    try {
      if (editing) {
        await dataAdapter.update('projects', editing.id, payload);
        push('Project updated.', 'success');
      } else {
        await dataAdapter.create('projects', { ...payload, createdAt: new Date().toISOString() });
        push('Project recorded. Completed projects become supporting competency evidence.', 'success');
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
      await dataAdapter.remove('projects', removing.id);
      await refresh();
      push('Project removed.', 'success');
      setRemoving(null);
    } catch (removeError) {
      push(errorMessage(removeError), 'error');
    } finally {
      setRemovingBusy(false);
    }
  };

  const statusTone = (status: Project['status']) =>
    status === 'completed' ? 'success' : status === 'in_progress' ? 'brand' : status === 'planned' ? 'neutral' : 'warning';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portfolio evidence"
        title="Projects & practical experience"
        description="Record what you built and what you personally contributed. Completed projects provide supporting evidence for linked competency domains."
        actions={<Button icon={Plus} onClick={openCreate}>Add project</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          active={filter}
          onChange={setFilter}
          tabs={[
            { key: 'all', label: 'All', count: data.projects.length },
            { key: 'completed', label: 'Completed' },
            { key: 'in_progress', label: 'In progress' },
            { key: 'planned', label: 'Planned' },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search projects" className="w-full sm:ml-auto sm:w-64" />
      </div>

      {projects.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={FolderKanban}
            title="No projects in this view"
            description="Add a class project, personal build or professional contribution. Link it to domains to make it usable as competency evidence."
            action={<Button size="sm" icon={Plus} onClick={openCreate}>Add your first project</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <Card key={project.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone(project.status)}>{project.status.replace('_', ' ')}</Badge>
                    <Badge tone="neutral">{project.category}</Badge>
                  </div>
                  <h2 className="mt-2 font-display text-base font-semibold text-navy-900">{project.title}</h2>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(project)} aria-label={`Edit ${project.title}`} />
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemoving(project)} aria-label={`Delete ${project.title}`} />
                </div>
              </div>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-navy-600">{project.description}</p>
              <div className="mt-3 rounded-lg bg-navy-50/70 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-navy-400">My contribution</p>
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-navy-600">{project.contribution}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.domainIds.map((domainId) => {
                  const domain = data.domains.find((entry) => entry.id === domainId);
                  return domain ? (
                    <span key={domainId} className="rounded-full border border-teal-100 bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">
                      {domain.name}
                    </span>
                  ) : null;
                })}
                {project.technologies.map((technology) => (
                  <span key={technology} className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-medium text-navy-600">
                    {technology}
                  </span>
                ))}
              </div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-navy-50 pt-3 text-xs text-navy-400">
                <span>{project.completionDate ? `Completed ${formatDate(project.completionDate)}` : 'Not completed yet'}</span>
                <div className="flex items-center gap-3">
                  {project.githubUrl ? (
                    <a href={project.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-navy-600 hover:text-navy-900">
                      <Github className="h-3.5 w-3.5" /> Code
                    </a>
                  ) : null}
                  {project.liveUrl ? (
                    <a href={project.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-navy-600 hover:text-navy-900">
                      <ExternalLink className="h-3.5 w-3.5" /> Live
                    </a>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <div className="flex items-start gap-3 p-5 text-sm leading-relaxed text-navy-600">
          <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <div>
            <p className="font-semibold text-navy-900">How projects count as evidence</p>
            <p className="mt-1 text-xs text-navy-500">
              Only completed projects raise the project-supported level for a linked domain. One project supports
              <strong> Developing</strong>; two or more support <strong>Proficient</strong>. Verification of the actual
              contribution remains with your administrator. Group projects require your individual contribution.
            </p>
          </div>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit project' : 'Add a project'}
        description="Describe the work and your personal contribution. Links must be public or accessible to reviewers."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button loading={saving} onClick={() => void save()}>{editing ? 'Save changes' : 'Add project'}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label="Project title" required>
            <Input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="CampusConnect — student organization portal" />
          </Field>
          <Field label="Description" required>
            <Textarea rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="What problem did it solve and who is it for?" />
          </Field>
          <Field label="Objectives">
            <Textarea rows={2} value={form.objectives} onChange={(event) => setForm((current) => ({ ...current, objectives: event.target.value }))} placeholder="What was the project meant to achieve?" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Category" required>
              <Select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as Project['category'] }))}>
                <option value="academic">Academic</option>
                <option value="personal">Personal</option>
                <option value="group">Group</option>
                <option value="professional">Professional</option>
              </Select>
            </Field>
            <Field label="Status" required>
              <Select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as Project['status'] }))}>
                <option value="planned">Planned</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
            <Field label="Completion date">
              <Input type="date" value={form.completionDate} onChange={(event) => setForm((current) => ({ ...current, completionDate: event.target.value }))} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Technologies" hint="comma separated">
              <Input value={form.technologies} onChange={(event) => setForm((current) => ({ ...current, technologies: event.target.value }))} placeholder="React, Node.js, SQLite" />
            </Field>
            <Field label="Skills demonstrated" hint="comma separated">
              <Input value={form.skills} onChange={(event) => setForm((current) => ({ ...current, skills: event.target.value }))} placeholder="API design, testing" />
            </Field>
          </div>
          <Field label="Competency domains supported" hint="completed projects become evidence">
            <div className="grid gap-2 rounded-lg border border-navy-100 p-3 sm:grid-cols-2">
              {data.domains.map((domain) => (
                <label key={domain.id} className="flex items-center gap-2 text-xs text-navy-600">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                    checked={form.domainIds.includes(domain.id)}
                    onChange={(event) =>
                      setForm((current) => ({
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
          <Field label="Your contribution" required hint="be specific, especially for group work">
            <Textarea rows={3} value={form.contribution} onChange={(event) => setForm((current) => ({ ...current, contribution: event.target.value }))} placeholder="I owned the front-end architecture and accessibility review. I did not write the deployment scripts." />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Repository URL">
              <Input value={form.githubUrl} onChange={(event) => setForm((current) => ({ ...current, githubUrl: event.target.value }))} placeholder="https://github.com/…" />
            </Field>
            <Field label="Live demonstration URL">
              <Input value={form.liveUrl} onChange={(event) => setForm((current) => ({ ...current, liveUrl: event.target.value }))} placeholder="https://…" />
            </Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete this project?"
        message="The project record and its supporting evidence link will be removed. This cannot be undone."
        confirmLabel="Delete project"
        danger
        loading={removingBusy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
