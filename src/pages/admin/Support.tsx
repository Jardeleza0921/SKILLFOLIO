import { useMemo, useState } from 'react';
import { LifeBuoy, MessageSquare, Send, UserRound } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useAuth, errorMessage } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { dataAdapter } from '../../services';
import type { SupportRequest } from '../../types';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  Spinner,
  Tabs,
} from '../../components/ui';
import { formatDateTime } from '../../lib/utils';

type Filter = 'open' | 'in_progress' | 'resolved' | 'all';

export default function AdminSupport() {
  const { data, loading, error, reload } = useAdminData();
  const { user } = useAuth();
  const { push } = useToast();
  const [filter, setFilter] = useState<Filter>('open');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState<SupportRequest['status']>('in_progress');
  const [busy, setBusy] = useState(false);

  const requests = useMemo(() => {
    if (!data) return [];
    return [...data.requests]
      .filter((request) => (filter === 'all' ? true : request.status === filter))
      .filter((request) => {
        if (!search) return true;
        const student = data.profiles.find((profile) => profile.id === request.studentId);
        return `${request.subject} ${request.message} ${student?.firstName ?? ''} ${student?.lastName ?? ''}`.toLowerCase().includes(search.toLowerCase());
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [data, filter, search]);

  if (loading || !data) return <Spinner label="Loading support queue" />;
  if (error) return <EmptyState icon={LifeBuoy} title="Could not load support requests" description={error} />;

  const selected = selectedId ? data.requests.find((request) => request.id === selectedId) ?? null : null;
  const thread = selected ? data.responses.filter((response) => response.requestId === selected.id) : [];
  const student = selected ? data.profiles.find((profile) => profile.id === selected.studentId) : null;

  const send = async () => {
    if (!selected || !reply.trim()) return;
    setBusy(true);
    try {
      await dataAdapter.runAction('support.respond', { requestId: selected.id, message: reply.trim(), status });
      await reload();
      setReply('');
      push('Reply sent and request status updated.', 'success');
    } catch (replyError) {
      push(errorMessage(replyError), 'error');
    } finally {
      setBusy(false);
    }
  };

  const openRequest = (request: SupportRequest) => {
    setSelectedId(request.id);
    setStatus(request.status === 'open' ? 'in_progress' : request.status);
    setReply('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support & administration"
        title="Student support queue"
        description="Reply to support requests and track their status. Responses are tied to the authenticated administrator account."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          active={filter}
          onChange={setFilter}
          tabs={[
            { key: 'open', label: 'Open', count: data.requests.filter((request) => request.status === 'open').length },
            { key: 'in_progress', label: 'In progress', count: data.requests.filter((request) => request.status === 'in_progress').length },
            { key: 'resolved', label: 'Resolved', count: data.requests.filter((request) => request.status === 'resolved').length },
            { key: 'all', label: 'All', count: data.requests.length },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search subject or student" className="w-full sm:ml-auto sm:w-72" />
      </div>

      {requests.length === 0 ? (
        <Card className="p-5"><EmptyState icon={LifeBuoy} title="No requests in this view" description="Adjust the filter or search term." /></Card>
      ) : (
        <div className="space-y-2">
          {requests.map((request) => {
            const profile = data.profiles.find((entry) => entry.id === request.studentId);
            const responses = data.responses.filter((response) => response.requestId === request.id);
            return (
              <Card key={request.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={request.status === 'open' ? 'warning' : request.status === 'in_progress' ? 'brand' : request.status === 'resolved' ? 'success' : 'neutral'}>{request.status.replace('_', ' ')}</Badge>
                      <Badge tone="neutral">{request.category}</Badge>
                      {request.priority === 'high' ? <Badge tone="danger">high</Badge> : null}
                    </div>
                    <h2 className="mt-2 font-display text-sm font-semibold text-ink">{request.subject}</h2>
                    <p className="mt-0.5 text-[11px] text-ink-subtle">
                      {profile ? `${profile.firstName} ${profile.lastName}` : 'Unknown student'} · {formatDateTime(request.createdAt)} · {responses.length} repl{responses.length === 1 ? 'y' : 'ies'}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{request.message}</p>
                  </div>
                  <Button size="sm" variant="secondary" icon={MessageSquare} onClick={() => openRequest(request)}>Open thread</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Alert tone="info">
        Never ask a student for their password. Account issues should be resolved through account status and a forced sign-out, not
        by handling credentials.
      </Alert>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.subject ?? 'Request'}
        description={selected ? `${student ? `${student.firstName} ${student.lastName}` : 'Student'} · ${selected.category} · ${formatDateTime(selected.createdAt)}` : undefined}
        size="lg"
        footer={
          selected ? (
            <div className="flex w-full flex-wrap items-center gap-2">
              <Select value={status} onChange={(event) => setStatus(event.target.value as SupportRequest['status'])} className="h-10 w-40">
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </Select>
              <Input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a reply to the student…" className="min-w-[12rem] flex-1" onKeyDown={(event) => { if (event.key === 'Enter') void send(); }} />
              <Button icon={Send} loading={busy} disabled={!reply.trim()} onClick={() => void send()}>Send</Button>
            </div>
          ) : undefined
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-canvas-soft p-3 text-sm leading-relaxed text-ink-soft">{selected.message}</div>
            <div className="space-y-2">
              {thread.map((response) => (
                <div key={response.id} className={`rounded-lg border px-3 py-2 ${response.authorRole === 'admin' ? 'border-brand-100 bg-brand-50/60' : 'border-line'}`}>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex items-center gap-1 font-semibold text-ink-soft">
                      {response.authorRole === 'admin' ? <><ShieldIcon /> Administrator</> : <><UserRound className="h-3 w-3" /> Student</>}
                    </span>
                    <span className="text-ink-subtle">{formatDateTime(response.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{response.message}</p>
                </div>
              ))}
              {thread.length === 0 ? <p className="text-xs text-ink-subtle">No replies yet.</p> : null}
            </div>
            <p className="text-[11px] text-ink-subtle">
              Replying as {user?.name}. The student sees the status change immediately in their portal.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function ShieldIcon() {
  return <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-brand-600 text-[8px] font-bold text-white">A</span>;
}
