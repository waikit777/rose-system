import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageShell from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StatusBadge from '@/components/StatusBadge';
import TaskForm from '@/components/tasks/TaskForm';
import { userDisplayName } from '@/lib/userName';
import { useToast } from '@/components/ui/use-toast';
import { friendlyError } from '@/lib/formErrors';
import { isPermissionError } from '@/lib/loadErrors';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { Plus, Pencil, Trash2, ClipboardList, CalendarDays, User, Radio, FileText, Inbox, FilterX } from 'lucide-react';

const FILTER_STATUSES = [
  { value: 'all', label: 'All statuses' },
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'late', label: 'Late' },
  { value: 'completed', label: 'Completed' },
];

export default function OutreachTasks() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isCoordinator = user?.role === 'coordinator' || user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({ event: 'all', leader: 'all', status: 'all' });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [taskRes, eventRes, reportRes] = await Promise.all([
        base44.functions.invoke('supabaseData', { entity: 'outreach_task', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'event', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'list' }),
      ]);
      setItems(taskRes.data?.items || []);
      setEvents(eventRes.data?.items || []);
      setReports(reportRes.data?.items || []);
      if (isCoordinator) {
        try {
          const res = await base44.functions.invoke('listAssignees', {});
          setAssignees(res.data?.assignees || []);
        } catch { setAssignees([]); }
      }
    } catch (e) {
      setError(e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const leaderName = (id) => { const a = assignees.find((x) => x.id === id); return a ? userDisplayName(a) : '—'; };
  const eventTitle = (id) => events.find((e) => e.id === id)?.title || '—';

  const reportMap = useMemo(() => {
    const m = {};
    reports.forEach((r) => { if (r.outreach_task_id) m[r.outreach_task_id] = true; });
    return m;
  }, [reports]);
  const today = new Date().toISOString().slice(0, 10);
  const taskStatus = (t) => {
    if (t.status === 'completed') return 'completed';
    if (reportMap[t.id]) return 'submitted';
    if (t.due_date && t.due_date < today) return 'late';
    if (t.status === 'in_progress') return 'in_progress';
    return 'not_started';
  };

  const filtered = items.filter((t) => {
    if (filters.event !== 'all' && t.event_id !== filters.event) return false;
    if (isCoordinator && filters.leader !== 'all' && t.community_leader_id !== filters.leader) return false;
    if (filters.status !== 'all' && taskStatus(t) !== filters.status) return false;
    return true;
  });

  const hasFilters = filters.event !== 'all' || filters.status !== 'all' || filters.leader !== 'all';
  const clearFilters = () => setFilters({ event: 'all', leader: 'all', status: 'all' });

  const openNew = () => { setEditTask(null); setOpen(true); };
  const openEdit = (t) => { setEditTask(t); setOpen(true); };

  const handleSubmit = async (payload) => {
    if (editTask) {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_task', action: 'update', id: editTask.id, data: payload });
      toast({ title: 'Task updated', description: 'Your changes have been saved.' });
    } else {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_task', action: 'create', data: payload });
      toast({ title: 'Task assigned', description: 'The community leader can now see this task.' });
    }
    setOpen(false);
    await load();
  };

  // Deleting a task is permanent, so it always goes through a confirmation.
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_task', action: 'delete', id: deleteTarget.id });
      toast({ title: 'Task deleted', description: `"${deleteTarget.title}" has been removed.` });
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not delete task',
        description: friendlyError(e, 'The task could not be deleted. Please try again.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  if (error) {
    return (
      <PageShell
        title={isCoordinator ? 'Outreach Tasks' : 'My Outreach Tasks'}
        description={isCoordinator ? 'Assign outreach tasks to community leaders and track progress.' : 'Tasks assigned to you by coordinators.'}
      >
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the outreach tasks."}
          description={isPermissionError(error) ? 'Ask a coordinator if you need access to these tasks.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      </PageShell>
    );
  }

  return (
    <PageShell
      title={isCoordinator ? 'Outreach Tasks' : 'My Outreach Tasks'}
      description={isCoordinator ? 'Assign outreach tasks to community leaders and track progress.' : 'Tasks assigned to you by coordinators.'}
      actions={isCoordinator && <Button onClick={openNew} className="bg-rose-600 hover:bg-rose-700"><Plus className="h-4 w-4 mr-2" />Assign Outreach Task</Button>}
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Select value={filters.event} onValueChange={(v) => setFilters((f) => ({ ...f, event: v }))}>
          <SelectTrigger aria-label="Filter tasks by event"><SelectValue placeholder="All events" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All events</SelectItem>
            {events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}
          </SelectContent>
        </Select>
        {isCoordinator && (
          <Select value={filters.leader} onValueChange={(v) => setFilters((f) => ({ ...f, leader: v }))}>
            <SelectTrigger aria-label="Filter tasks by community leader"><SelectValue placeholder="All leaders" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All leaders</SelectItem>
              {assignees.map((a) => <SelectItem key={a.id} value={a.id}>{userDisplayName(a)}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select value={filters.status} onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}>
          <SelectTrigger aria-label="Filter tasks by status"><SelectValue /></SelectTrigger>
          <SelectContent>{FILTER_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {loading ? (
        <SkeletonGrid count={4} height="h-40" label="Loading outreach tasks" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={items.length === 0
            ? (isCoordinator ? 'No outreach tasks yet.' : 'No outreach tasks assigned.')
            : 'No outreach tasks match the current filters.'}
          description={items.length === 0
            ? (isCoordinator ? 'Assign a task to a community leader to get started.' : 'A coordinator will assign outreach tasks to you.')
            : 'Try a different event, community leader or status.'}
          action={items.length === 0
            ? (isCoordinator && <Button onClick={openNew} className="bg-rose-600 hover:bg-rose-700"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Assign Outreach Task</Button>)
            : (hasFilters && <Button variant="outline" onClick={clearFilters}><FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters</Button>)}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((t) => (
            <Card key={t.id} className="flex flex-col shadow-sm">
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 flex-1 font-medium leading-snug break-words">{t.title}</h3>
                  <StatusBadge status={taskStatus(t)} />
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <p className="flex items-center gap-2 text-muted-foreground"><ClipboardList className="h-4 w-4" />{eventTitle(t.event_id)}</p>
                  {isCoordinator && <p className="flex items-center gap-2 text-muted-foreground"><User className="h-4 w-4" />{leaderName(t.community_leader_id)}</p>}
                  <p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="h-4 w-4" />Due {t.due_date || '—'}</p>
                  {t.outreach_channel && <p className="flex items-center gap-2 text-muted-foreground"><Radio className="h-4 w-4" />{t.outreach_channel}</p>}
                </div>
                {t.updated_at && <p className="mt-2 text-xs text-muted-foreground">Updated {String(t.updated_at).slice(0, 10)}</p>}
                {t.description && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{t.description}</p>}
                <div className="mt-5 flex flex-wrap gap-2 pt-1">
                  <Button asChild variant="outline" size="sm"><Link to={`/reports?task=${t.id}`}><FileText className="mr-1 h-4 w-4" />Submit Report</Link></Button>
                  {isCoordinator && <Button variant="outline" size="sm" onClick={() => openEdit(t)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>}
                  {isCoordinator && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-rose-600 hover:text-rose-700"
                      aria-label={`Delete task ${t.title}`}
                      onClick={() => setDeleteTarget(t)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isCoordinator && (
        <TaskForm open={open} onOpenChange={setOpen} initial={editTask} events={events} assignees={assignees} onSubmit={handleSubmit} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Delete this outreach task?"
        description={deleteTarget
          ? `"${deleteTarget.title}" will be permanently deleted. Reports already submitted stay in Outreach Reports. This cannot be undone.`
          : ''}
        confirmLabel="Delete Task"
        busy={deleting}
        onConfirm={confirmDelete}
      />
    </PageShell>
  );
}