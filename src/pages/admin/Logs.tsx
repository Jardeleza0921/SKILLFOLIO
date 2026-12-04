import { useMemo, useState } from 'react';
import { MonitorCog, ShieldCheck, UserRound } from 'lucide-react';
import { useAdminData } from '../../hooks/useAdminData';
import { Badge, Card, CardHeader, EmptyState, PageHeader, SearchInput, Select, Spinner } from '../../components/ui';
import { formatDateTime } from '../../lib/utils';

export default function AdminLogs() {
  const { data, loading, error } = useAdminData();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [windowDays, setWindowDays] = useState('90');

  const logs = useMemo(() => {
    if (!data) return [];
    return [...data.logs]
      .filter((log) => (role === 'all' ? true : log.actorRole === role))
      .filter((log) => {
        if (windowDays === 'all') return true;
        return Date.now() - new Date(log.createdAt).getTime() <= Number(windowDays) * 86400000;
      })
      .filter((log) =>
        search
          ? `${log.action} ${log.details} ${log.entity} ${log.actorId}`.toLowerCase().includes(search.toLowerCase())
          : true,
      )
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [data, search, role, windowDays]);

  if (loading || !data) return <Spinner label="Loading audit log" />;
  if (error) return <EmptyState icon={MonitorCog} title="Could not load the audit log" description={error} />;

  const actorName = (actorId: string) => data.users.find((user) => user.id === actorId)?.name ?? actorId;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Activity & audit log"
        description="Every entry names the authenticated actor that performed it. Administrative actions are append-only through the API."
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search action, detail or entity" />
          <Select value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="all">All actors</option>
            <option value="admin">Administrators</option>
            <option value="student">Students</option>
          </Select>
          <Select value={windowDays} onChange={(event) => setWindowDays(event.target.value)}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </Select>
        </div>
      </Card>

      <Card>
        <CardHeader title={`${logs.length} event(s)`} description="Newest first. Audit entries are not editable from the interface." />
        <div className="overflow-x-auto">
          {logs.length === 0 ? (
            <div className="p-5"><EmptyState icon={MonitorCog} title="No events in this window" description="Widen the date range or clear the search." /></div>
          ) : (
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">When</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Entity</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 text-[11px] text-ink-subtle">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-1.5 text-xs text-ink-soft">
                        {log.actorRole === 'admin' ? <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> : <UserRound className="h-3.5 w-3.5 text-ink-subtle" />}
                        {actorName(log.actorId)}
                      </span>
                      <Badge tone={log.actorRole === 'admin' ? 'brand' : 'neutral'} className="mt-1">{log.actorRole}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-medium text-ink">{log.action}</td>
                    <td className="px-4 py-2.5 text-[11px] text-ink-muted">{log.entity}{log.entityId ? <span className="block text-ink-subtle">{log.entityId}</span> : null}</td>
                    <td className="px-4 py-2.5 text-[11px] text-ink-muted">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <p className="text-xs text-ink-subtle">
        Demo mode includes seeded audit entries so the interface has data to show. Live actions append new rows with the
        authenticated administrator’s identity.
      </p>
    </div>
  );
}
