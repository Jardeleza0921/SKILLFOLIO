import { useMemo, useState } from 'react';
import { Paperclip, Search, ShieldCheck, ShieldX, Award } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import type { Certification } from '../../types';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  Spinner,
  Tabs,
  Textarea,
} from '../../components/ui';
import { formatDate } from '../../lib/utils';

type Filter = 'pending' | 'verified' | 'rejected' | 'all';

export default function AdminCertifications() {
  const { data, loading, error, reload } = useAdminData();
  const { push } = useToast();
  const [filter, setFilter] = useState<Filter>('pending');
  const [search, setSearch] = useState('');
  const [reviewing, setReviewing] = useState<{ certification: Certification; decision: 'verified' | 'rejected' } | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.certifications
      .filter((certification) => (filter === 'all' ? true : certification.status === filter))
      .filter((certification) => {
        if (!search) return true;
        const profile = data.profiles.find((entry) => entry.id === certification.studentId);
        return `${certification.name} ${certification.issuer} ${profile?.firstName ?? ''} ${profile?.lastName ?? ''}`.toLowerCase().includes(search.toLowerCase());
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [data, filter, search]);

  if (loading || !data) return <Spinner label="Loading certification reviews" />;
  if (error) return <EmptyState icon={Award} title="Could not load certifications" description={error} />;

  const decide = async () => {
    if (!reviewing) return;
    setReviewError(null);
    if (reviewing.decision === 'rejected' && notes.trim().length < 10) {
      setReviewError('Provide a clear reason for the rejection (at least 10 characters).');
      return;
    }
    setBusy(true);
    try {
      await dataAdapter.runAction('certification.review', {
        certificationId: reviewing.certification.id,
        decision: reviewing.decision,
        notes: notes.trim(),
      });
      await reload();
      push(`Certification ${reviewing.decision}.`, 'success');
      setReviewing(null);
      setNotes('');
    } catch (reviewError) {
      setReviewError(errorMessage(reviewError));
    } finally {
      setBusy(false);
    }
  };

  const studentName = (studentId: string) => {
    const profile = data.profiles.find((entry) => entry.id === studentId);
    return profile ? `${profile.firstName} ${profile.lastName}` : 'Unknown student';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Credential & portfolio monitoring"
        title="Credentials & awards"
        description="Inspect certification evidence and record a decision. Uploaded certificates are never verified automatically, and only verified evidence raises a competency level. Student-entered achievements and experience are monitored below."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          active={filter}
          onChange={setFilter}
          tabs={[
            { key: 'pending', label: 'Pending', count: data.certifications.filter((certification) => certification.status === 'pending').length },
            { key: 'verified', label: 'Verified', count: data.certifications.filter((certification) => certification.status === 'verified').length },
            { key: 'rejected', label: 'Rejected', count: data.certifications.filter((certification) => certification.status === 'rejected').length },
            { key: 'all', label: 'All', count: data.certifications.length },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search student, certificate or issuer" className="w-full sm:ml-auto sm:w-72" />
      </div>

      {rows.length === 0 ? (
        <Card className="p-5">
          <EmptyState icon={Search} title="No certification records in this view" description="Adjust the status filter or search term. Students submit certification records from their portal." />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((certification) => {
            const profile = data.profiles.find((entry) => entry.id === certification.studentId);
            return (
              <Card key={certification.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={certification.status === 'verified' ? 'success' : certification.status === 'pending' ? 'warning' : certification.status === 'rejected' ? 'danger' : 'neutral'}>
                        {certification.status}
                      </Badge>
                      <Badge tone="neutral">{certification.category}</Badge>
                      {certification.fileUrl ? (
                        <a href={certification.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline">
                          <Paperclip className="h-3 w-3" /> Inspect evidence
                        </a>
                      ) : (
                        <span className="text-[11px] text-ink-subtle">No attachment</span>
                      )}
                    </div>
                    <h2 className="mt-2 font-display text-base font-semibold text-ink">{certification.name}</h2>
                    <p className="text-sm text-ink-muted">{certification.issuer}</p>
                    <p className="mt-1 text-xs text-ink-subtle">
                      {studentName(certification.studentId)} · {profile?.course ?? ''} · issued {formatDate(certification.issueDate)}
                      {certification.expirationDate ? ` · expires ${formatDate(certification.expirationDate)}` : ''}
                      {certification.reference ? ` · ref ${certification.reference}` : ''}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {(certification.domainIds ?? []).map((domainId) => (
                        <span key={domainId} className="rounded-full bg-canvas-soft px-2 py-0.5 text-[10px] text-ink-muted">
                          {data.domains.find((domain) => domain.id === domainId)?.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {certification.status === 'pending' ? (
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" icon={ShieldX} className="text-rose-600" onClick={() => { setReviewing({ certification, decision: 'rejected' }); setNotes(''); setReviewError(null); }}>
                          Reject
                        </Button>
                        <Button size="sm" icon={ShieldCheck} onClick={() => { setReviewing({ certification, decision: 'verified' }); setNotes(''); setReviewError(null); }}>
                          Verify
                        </Button>
                      </div>
                    ) : (
                      <div className="max-w-xs text-right text-[11px] text-ink-subtle">
                        <p>Reviewed {formatDate(certification.reviewedAt)}</p>
                        <p>by {data.users.find((user) => user.id === certification.reviewedBy)?.name ?? 'administrator'}</p>
                      </div>
                    )}
                    {certification.reviewNotes ? (
                      <p className={`max-w-sm rounded-lg px-3 py-2 text-[11px] leading-relaxed ${certification.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-canvas-soft text-ink-muted'}`}>
                        {certification.reviewNotes}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Alert tone="info" title="Verification is evidence-based">
        Verify only after checking the issuing organisation, the reference number and the attached evidence. Verification creates a
        certification-supported competency level and an audit trail entry; rejection requires a reason shown to the student.
      </Alert>

      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={reviewing?.decision === 'verified' ? 'Verify certification' : 'Reject certification'}
        description={reviewing ? `${reviewing.certification.name} · ${studentName(reviewing.certification.studentId)}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewing(null)} disabled={busy}>Cancel</Button>
            <Button variant={reviewing?.decision === 'rejected' ? 'danger' : 'primary'} loading={busy} onClick={() => void decide()}>
              {reviewing?.decision === 'verified' ? 'Verify certification' : 'Reject certification'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {reviewError ? <Alert tone="danger">{reviewError}</Alert> : null}
          <div className="rounded-lg bg-canvas-soft px-3 py-2 text-xs text-ink-muted">
            <p><span className="font-semibold">Issuer:</span> {reviewing?.certification.issuer}</p>
            <p><span className="font-semibold">Reference:</span> {reviewing?.certification.reference ?? '—'}</p>
            <p><span className="font-semibold">Issued:</span> {formatDate(reviewing?.certification.issueDate)}</p>
          </div>
          <Field label="Review note" required={reviewing?.decision === 'rejected'} hint="stored with the decision and shown to the student">
            <Textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={reviewing?.decision === 'verified' ? 'Reference checked against the issuing platform directory.' : 'Explain what could not be verified.'} />
          </Field>
          <Alert tone={reviewing?.decision === 'rejected' ? 'danger' : 'warning'}>
            {reviewing?.decision === 'verified'
              ? 'The certificate becomes verified evidence and may raise the linked competency domains. A history record is written.'
              : 'The student keeps the record and sees your reason, but it will not count as verified evidence.'}
          </Alert>
        </div>
      </Modal>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Pending', value: data.certifications.filter((entry) => entry.status === 'pending').length },
          { label: 'Verified', value: data.certifications.filter((entry) => entry.status === 'verified').length },
          { label: 'Students with verified evidence', value: new Set(data.certifications.filter((entry) => entry.status === 'verified').map((entry) => entry.studentId)).size },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Achievement & experience records"
          description="Student-entered activity shown for monitoring. These records support the resume and portfolio but are not independently verified evidence."
          action={<Badge tone="neutral">{data.achievements.length} record(s)</Badge>}
        />
        {data.achievements.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Award} title="No achievement records yet" description="Students add internships, competitions, seminars and awards from their portal." />
          </div>
        ) : (
          <div className="divide-y divide-line">
            {data.achievements
              .slice()
              .sort((a, b) => (a.date < b.date ? 1 : -1))
              .slice(0, 12)
              .map((record) => (
                <div key={record.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{record.title}</p>
                    <p className="text-xs text-ink-muted">
                      {studentName(record.studentId)} · {record.organization} · {formatDate(record.date)}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-subtle">{record.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone="neutral">{record.category}</Badge>
                    {record.fileUrl ? (
                      <a href={record.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline">
                        <Paperclip className="h-3 w-3" /> Evidence
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
          </div>
        )}
      </Card>
    </div>
  );
}
