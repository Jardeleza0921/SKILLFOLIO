import { useState } from 'react';
import { CheckCircle2, LifeBuoy, MessageSquare, Plus, Send } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { SupportRequest } from '../../types';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Textarea,
} from '../../components/ui';
import { formatDateTime } from '../../lib/utils';

const categories: { value: SupportRequest['category']; label: string }[] = [
  { value: 'account', label: 'Account access' },
  { value: 'academic', label: 'Academic record' },
  { value: 'assessment', label: 'Assessment or questionnaire' },
  { value: 'portfolio', label: 'Portfolio or certification' },
  { value: 'technical', label: 'Technical problem' },
  { value: 'other', label: 'Other' },
];

export default function StudentSupport() {
  const { data, loading, refresh } = useWorkspace();
  const { push } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<SupportRequest | null>(null);
  const [form, setForm] = useState({ subject: '', category: 'technical' as SupportRequest['category'], message: '', priority: 'normal' as SupportRequest['priority'] });
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading || !data) return <Spinner label="Loading support requests" />;

  const requests = [...data.requests].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const openCount = requests.filter((request) => request.status === 'open' || request.status === 'in_progress').length;
  const thread = selected ? data.responses.filter((response) => response.requestId === selected.id) : [];

  const submitRequest = async () => {
    setError(null);
    if (!form.subject.trim() || form.message.trim().length < 20) {
      setError('Add a subject and describe the issue in at least 20 characters.');
      return;
    }
    setBusy(true);
    try {
      await dataAdapter.create('supportRequests', {
        studentId: data.profile?.id,
        subject: form.subject.trim(),
        category: form.category,
        message: form.message.trim(),
        priority: form.priority,
        status: 'open',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Partial<SupportRequest>);
      await refresh();
      push('Support request submitted. An administrator will review it.', 'success');
      setCreateOpen(false);
      setForm({ subject: '', category: 'technical', message: '', priority: 'normal' });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;
    setBusy(true);
    try {
      await dataAdapter.runAction('support.respond', { requestId: selected.id, message: reply.trim() });
      await refresh();
      setReply('');
      push('Reply sent.', 'success');
    } catch (replyError) {
      push(errorMessage(replyError), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Help"
        title="Support requests"
        description="Ask about account access, academic records, assessments, portfolio evidence or technical problems. Replies are tied to your account."
        actions={<Button icon={Plus} onClick={() => setCreateOpen(true)}>New request</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Open requests</p>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{openCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Resolved</p>
          <p className="mt-1 font-display text-2xl font-semibold text-teal-700">{requests.filter((request) => request.status === 'resolved').length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Total</p>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{requests.length}</p>
        </Card>
      </div>

      {requests.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={LifeBuoy}
            title="No support requests"
            description="If something in your record is wrong or a feature is not working, open a request and include what you expected to happen."
            action={<Button size="sm" icon={Plus} onClick={() => setCreateOpen(true)}>New request</Button>}
          />
        </Card>
      ) : (
        <div className="space-y-2">
          {requests.map((request) => {
            const responses = data.responses.filter((response) => response.requestId === request.id);
            return (
              <Card key={request.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={request.status === 'open' ? 'warning' : request.status === 'in_progress' ? 'brand' : request.status === 'resolved' ? 'success' : 'neutral'}>
                        {request.status.replace('_', ' ')}
                      </Badge>
                      <Badge tone="neutral">{request.category}</Badge>
                      {request.priority === 'high' ? <Badge tone="danger">high priority</Badge> : null}
                    </div>
                    <h2 className="mt-2 font-display text-sm font-semibold text-ink">{request.subject}</h2>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{request.message}</p>
                    <p className="mt-1 text-[11px] text-ink-subtle">
                      Opened {formatDateTime(request.createdAt)} · {responses.length} repl{responses.length === 1 ? 'y' : 'ies'}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" icon={MessageSquare} onClick={() => setSelected(request)}>
                    View thread
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Alert tone="info" title="Privacy reminder">
        Support threads are visible to you and administrators. Do not paste passwords, API keys or other secrets into a request.
      </Alert>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New support request"
        description="Be specific: what you tried, what happened, and what you expected."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={busy}>Cancel</Button>
            <Button loading={busy} onClick={() => void submitRequest()}>Submit request</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label="Subject" required>
            <Input value={form.subject} onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))} placeholder="Certificate attachment did not upload" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" required>
              <Select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as SupportRequest['category'] }))}>
                {categories.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as SupportRequest['priority'] }))}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </Select>
            </Field>
          </div>
          <Field label="Describe the issue" required hint={`${form.message.length} characters, minimum 20`}>
            <Textarea rows={5} value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} placeholder="Steps to reproduce, error message (without secrets), and what you expected." />
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.subject ?? 'Request'}
        description={selected ? `${categories.find((category) => category.value === selected.category)?.label} · opened ${formatDateTime(selected.createdAt)}` : undefined}
        size="lg"
        footer={
          selected && selected.status !== 'closed' ? (
            <div className="flex w-full items-center gap-2">
              <Input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a reply…" onKeyDown={(event) => { if (event.key === 'Enter') void sendReply(); }} />
              <Button icon={Send} loading={busy} onClick={() => void sendReply()} disabled={!reply.trim()}>Send</Button>
            </div>
          ) : undefined
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-canvas-soft p-3 text-sm leading-relaxed text-ink-soft">{selected.message}</div>
            {thread.length === 0 ? (
              <p className="text-xs text-ink-subtle">No replies yet. Administrators usually respond within two school days.</p>
            ) : (
              <div className="space-y-2">
                {thread.map((response) => (
                  <div key={response.id} className={`rounded-lg border px-3 py-2 ${response.authorRole === 'admin' ? 'border-brand-100 bg-brand-50/60' : 'border-line bg-surface'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-ink-soft">{response.authorRole === 'admin' ? 'Administrator' : 'You'}</p>
                      <span className="text-[10px] text-ink-subtle">{formatDateTime(response.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{response.message}</p>
                  </div>
                ))}
              </div>
            )}
            {selected.status === 'resolved' ? (
              <p className="flex items-center gap-1.5 text-xs font-medium text-teal-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Marked resolved. Reply if the issue returns.
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
