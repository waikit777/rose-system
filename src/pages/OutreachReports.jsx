import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageShell from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StatusBadge from '@/components/StatusBadge';
import ReportForm from '@/components/reports/ReportForm';
import { userDisplayName } from '@/lib/userName';
import ReportField from '@/components/reports/ReportField';
import DeleteReportDialog from '@/components/reports/DeleteReportDialog';
import DeletedReportsSection from '@/components/reports/DeletedReportsSection';
import ReportEditDialog from '@/components/reports/ReportEditDialog';
import { resolveLeaderName } from '@/lib/leaderName';
import { friendlyError } from '@/lib/formErrors';
import { isPermissionError } from '@/lib/loadErrors';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { useToast } from '@/components/ui/use-toast';
import { Plus, CheckCircle2, User, CalendarDays, Radio, Users, ThumbsUp, Phone, Inbox, AlertTriangle, FileText, Trash2, Pencil, FilterX } from 'lucide-react';

const CHANNELS = ['Door-to-Door', 'Phone', 'Paper Form', 'Community Meeting', 'SMS/WhatsApp', 'Social Media', 'Email', 'Other'];
const REPORT_STATUSES = ['Submitted', 'Missing', 'Late', 'Updated', 'Possible Duplicate'];

export default function OutreachReports() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isCoordinator = user?.role === 'coordinator' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState({ event: 'all', leader: 'all', status: 'all', channel: 'all' });
  const [presetTaskId, setPresetTaskId] = useState('');
  const [deleted, setDeleted] = useState({ items: [], profiles: [] });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reportRes, taskRes, eventRes] = await Promise.all([
        base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'outreach_task', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'event', action: 'list' }),
      ]);
      setItems(reportRes.data?.items || []);
      setProfiles(reportRes.data?.profiles || []);
      setTasks(taskRes.data?.items || []);
      setEvents(eventRes.data?.items || []);
      if (isCoordinator) {
        try {
          const res = await base44.functions.invoke('listAssignees', {});
          setAssignees(res.data?.assignees || []);
        } catch { setAssignees([]); }
      }
      if (isAdmin) {
        // Deleted Reports are Admin-only and queried separately — the active list
        // never returns soft-deleted rows.
        try {
          const res = await base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'listDeleted' });
          setDeleted({ items: res.data?.items || [], profiles: res.data?.profiles || [] });
        } catch { setDeleted({ items: [], profiles: [] }); }
      }
      const urlParams = new URLSearchParams(window.location.search);
      const task = urlParams.get('task');
      if (task) { setPresetTaskId(task); setOpen(true); }
    } catch (e) {
      setError(e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const eventTitle = (id) => events.find((e) => e.id === id)?.title || 'Unknown';
  const taskTitle = (id) => tasks.find((t) => t.id === id)?.title || 'Unknown';
  // Community Leader names come from the linked profile record (resolved
  // server-side), with the signed-in user's own name and the email username as
  // fallbacks. "Unknown" only when the report stores no usable leader id.
  const profileRows = [...profiles, ...deleted.profiles];
  const leaderName = (id) => resolveLeaderName(id, { profiles: profileRows, assignees, currentUser: user });
  const canEditReport = (r) => user?.role === 'community_leader' && !!r.community_leader_id && r.community_leader_id === user.id;
  const fmtDate = (d) => (d ? String(d).slice(0, 10) : 'Unknown');
  const unknown = (v) => (v === null || v === undefined || v === '' ? 'Unknown' : v);

  const displayStatus = (r) => {
    if (r.report_status === 'Possible Duplicate') return 'Possible Duplicate';
    if (r.updated_at && r.created_at && String(r.updated_at) !== String(r.created_at)) return 'Updated';
    const t = tasks.find((x) => x.id === r.outreach_task_id);
    if (t?.due_date && r.created_at && String(r.created_at).slice(0, 10) > t.due_date) return 'Late';
    return 'Submitted';
  };

  const markReviewed = async (r) => {
    await base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'update', id: r.id, data: { status: 'reviewed' } });
    await load();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'delete', id: deleteTarget.id });
      toast({ title: 'Report deleted', description: 'Moved to Deleted Reports. An Admin can restore it.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not delete report', description: friendlyError(error, 'The report could not be deleted. Please try again.') });
    }
    setDeleteTarget(null);
    await load();
  };

  const restore = async (r) => {
    try {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'restore', id: r.id });
      toast({ title: 'Report restored', description: 'It is back in the active Outreach Reports list.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not restore report', description: friendlyError(error, 'The report could not be restored. Please try again.') });
    }
    await load();
  };

  const handleSubmit = async (payload) => {
    await base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'create', data: payload });
    toast({
      title: isCoordinator ? 'Assisted report saved' : 'Report submitted',
      description: 'The report is now listed in Outreach Reports.',
    });
    setOpen(false);
    setPresetTaskId('');
    if (window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete('task');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
    await load();
  };

  // Community Leader self-service edit. The server re-checks ownership, so a
  // report that is not this leader's own is refused with 403.
  const handleUpdate = async (payload) => {
    try {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'update', id: editTarget.id, data: payload });
      toast({ title: 'Report updated', description: 'Your changes were saved and the report is marked Updated.' });
      setEditTarget(null);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not update report', description: friendlyError(error, 'You can only edit your own Outreach Reports.') });
    }
    await load();
  };

  const filtered = items.filter((r) => {
    if (filters.event !== 'all' && r.event_id !== filters.event) return false;
    if (isCoordinator && filters.leader !== 'all' && r.community_leader_id !== filters.leader) return false;
    if (filters.status !== 'all' && displayStatus(r) !== filters.status) return false;
    if (filters.channel !== 'all' && r.outreach_channel !== filters.channel) return false;
    return true;
  });

  const today = new Date().toISOString().slice(0, 10);
  const reportedTaskIds = new Set(items.map((r) => r.outreach_task_id));
  const missingTasks = tasks.filter((t) => t.due_date && t.due_date < today && !reportedTaskIds.has(t.id));
  const showMissing = filters.status === 'all' || filters.status === 'Missing';

  const hasFilters = filters.event !== 'all' || filters.leader !== 'all' || filters.status !== 'all' || filters.channel !== 'all';
  const clearFilters = () => setFilters({ event: 'all', leader: 'all', status: 'all', channel: 'all' });

  const openNew = () => { setPresetTaskId(''); setOpen(true); };

  if (error) {
    return (
      <PageShell
        title={isCoordinator ? 'Outreach Reports' : 'My Outreach Reports'}
        description={isCoordinator ? 'Review reports submitted by community leaders and add assisted entries.' : 'Submit reports on outreach you have conducted.'}
      >
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the outreach reports."}
          description={isPermissionError(error) ? 'Ask a coordinator if you need access to these reports.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      </PageShell>
    );
  }

  return (
    <PageShell
      title={isCoordinator ? 'Outreach Reports' : 'My Outreach Reports'}
      description={isCoordinator ? 'Review reports submitted by community leaders and add assisted entries.' : 'Submit reports on outreach you have conducted.'}
      actions={<Button onClick={openNew} className="bg-rose-600 hover:bg-rose-700"><Plus className="h-4 w-4 mr-2" />{isCoordinator ? 'Add Assisted Report' : 'Submit Report'}</Button>}
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select value={filters.event} onValueChange={(v) => setFilters((f) => ({ ...f, event: v }))}>
          <SelectTrigger aria-label="Filter reports by event"><SelectValue placeholder="All events" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All events</SelectItem>
            {events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}
          </SelectContent>
        </Select>
        {isCoordinator && (
          <Select value={filters.leader} onValueChange={(v) => setFilters((f) => ({ ...f, leader: v }))}>
            <SelectTrigger aria-label="Filter reports by community leader"><SelectValue placeholder="All leaders" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All leaders</SelectItem>
              {assignees.map((a) => <SelectItem key={a.id} value={a.id}>{userDisplayName(a)}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select value={filters.status} onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}>
          <SelectTrigger aria-label="Filter reports by status"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {REPORT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filters.channel} onValueChange={(v) => setFilters((f) => ({ ...f, channel: v }))}>
          <SelectTrigger aria-label="Filter reports by outreach channel"><SelectValue placeholder="All channels" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All channels</SelectItem>
            {CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {showMissing && missingTasks.length > 0 && (
        <Card className="mb-4 border-amber-200 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="font-medium">Missing reports ({missingTasks.length})</h3>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">Tasks past their due date with no report submitted.</p>
            <div className="mt-3 space-y-2">
              {missingTasks.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-100 bg-amber-50/50 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{eventTitle(t.event_id)} · Due {fmtDate(t.due_date)}{isCoordinator ? ` · ${leaderName(t.community_leader_id)}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status="Missing" />
                    <Button asChild variant="outline" size="sm"><Link to={`/reports?task=${t.id}`}><FileText className="mr-1 h-4 w-4" />Submit</Link></Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <SkeletonGrid count={4} height="h-52" label="Loading outreach reports" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={items.length === 0 ? 'No outreach reports yet.' : 'No outreach reports match the current filters.'}
          description={items.length === 0
            ? (isCoordinator ? 'Add an assisted report to record outreach conducted offline.' : 'Submit a report after your outreach activity.')
            : 'Try a different event, leader, status or channel.'}
          action={items.length === 0
            ? <Button onClick={openNew} className="bg-rose-600 hover:bg-rose-700"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />{isCoordinator ? 'Add Assisted Report' : 'Submit Report'}</Button>
            : (hasFilters && <Button variant="outline" onClick={clearFilters}><FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters</Button>)}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((r) => {
            const assisted = !!r.entered_by_user_id;
            return (
              <Card key={r.id} className="flex flex-col shadow-sm">
                <CardContent className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-medium leading-snug break-words">{taskTitle(r.outreach_task_id)}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />{fmtDate(r.report_date)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={displayStatus(r)} />
                      {r.status === 'reviewed' && <StatusBadge status="reviewed" />}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <ReportField icon={User} label="Community leader" value={leaderName(r.community_leader_id)} />
                    <ReportField icon={Radio} label="Outreach channel" value={unknown(r.outreach_channel)} />
                    <ReportField icon={Phone} label="Reporting method" value={unknown(r.reporting_method)} />
                    <ReportField icon={CalendarDays} label="Activity date" value={fmtDate(r.report_date)} />
                    <ReportField icon={Users} label="Estimated reach" value={r.households_contacted == null ? 'Unknown' : r.households_contacted} />
                    <ReportField icon={ThumbsUp} label="Reported responses" value={r.people_interested == null ? 'Unknown' : r.people_interested} />
                  </div>

                  {assisted && (
                    <div className="mt-3 rounded-lg border border-rose-100 bg-rose-50/50 p-3">
                      <p className="text-xs font-medium text-rose-700">Assisted entry</p>
                      <p className="mt-1 text-xs text-muted-foreground">Entered by staff · Entry {fmtDate(r.entry_date)}</p>
                    </div>
                  )}

                  {r.notes && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{r.notes}</p>}

                  {canEditReport(r) && (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button variant="outline" size="sm" onClick={() => setEditTarget(r)}>
                        <Pencil className="mr-1 h-4 w-4" />Edit
                      </Button>
                    </div>
                  )}

                  {(isCoordinator || isAdmin) && (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 pt-1">
                      {isCoordinator && r.status === 'submitted' && (
                        <Button variant="outline" size="sm" onClick={() => markReviewed(r)}><CheckCircle2 className="mr-1 h-4 w-4" />Mark reviewed</Button>
                      )}
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-rose-600 hover:text-rose-700"
                          aria-label={`Delete the report for ${taskTitle(r.outreach_task_id)}`}
                          onClick={() => setDeleteTarget(r)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {isAdmin && (
        <DeletedReportsSection
          items={deleted.items}
          taskTitle={taskTitle}
          eventTitle={eventTitle}
          leaderName={leaderName}
          deletedByName={(r) => {
            const p = deleted.profiles.find((x) => x.base44_user_id === r.deleted_by_user_id);
            return (p && userDisplayName(p)) || r.deleted_by_user_id || 'Unknown';
          }}
          onRestore={restore}
        />
      )}

      <DeleteReportDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        reportTitle={deleteTarget ? taskTitle(deleteTarget.outreach_task_id) : ''}
        onConfirm={confirmDelete}
      />

      <ReportForm open={open} onOpenChange={setOpen} mode={isCoordinator ? 'assisted' : 'direct'} tasks={tasks} assignees={assignees} presetTaskId={presetTaskId} onSubmit={handleSubmit} />

      <ReportEditDialog
        report={editTarget}
        open={!!editTarget}
        onOpenChange={(o) => { if (!o) setEditTarget(null); }}
        taskTitle={taskTitle}
        onSubmit={handleUpdate}
      />
    </PageShell>
  );
}