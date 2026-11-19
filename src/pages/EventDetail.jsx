import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageShell from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import StatusBadge from '@/components/StatusBadge';
import EventForm from '@/components/events/EventForm';
import EventRegistrationCard from '@/components/events/EventRegistrationCard';
import EventCover from '@/components/events/EventCover';
import EventLocationDetails from '@/components/events/EventLocationDetails';
import { Pencil, CalendarDays, Users, FileText, ClipboardList, ArrowLeft, Inbox, Tag } from 'lucide-react';
import { NO_CATEGORY_LABEL } from '@/lib/eventCategories';
import { useToast } from '@/components/ui/use-toast';
import ErrorState from '@/components/ErrorState';
import { isPermissionError } from '@/lib/loadErrors';

const fetchList = (entity) =>
  base44.functions.invoke('supabaseData', { entity, action: 'list' }).then((r) => r.data?.items || []);

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="break-words text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg border bg-slate-50/50 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const isResident = user?.role === 'user';
  const [event, setEvent] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [reports, setReports] = useState([]);
  const [interests, setInterests] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // Residents only see the public event record; internal outreach data is not
      // requested for them (and the server denies it independently).
      if (isResident) {
        const events = await fetchList('event');
        setEvent(events.find((e) => e.id === id) || null);
        return;
      }
      const [events, taskList, reportList, interestList, estimateList, decisionList] = await Promise.all([
        fetchList('event'), fetchList('outreach_task'), fetchList('outreach_report'),
        fetchList('interest_record'), fetchList('estimate_snapshot'), fetchList('outreach_decision'),
      ]);
      setEvent(events.find((e) => e.id === id) || null);
      setTasks(taskList.filter((t) => t.event_id === id));
      setReports(reportList.filter((r) => r.event_id === id));
      setInterests(interestList.filter((i) => i.event_id === id));
      setEstimates(estimateList.filter((s) => s.event_id === id));
      setDecisions(decisionList.filter((d) => d.event_id === id));
    } catch (e) {
      setError(e);
      setEvent(null);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [id, isResident]);

  const handleEdit = async (payload) => {
    await base44.functions.invoke('supabaseData', { entity: 'event', action: 'update', id, data: payload });
    toast({ title: 'Event updated', description: 'Your changes have been saved.' });
    setOpen(false);
    await load();
  };

  if (loading) {
    return (
      <PageShell title="Event">
        <div className="space-y-4" role="status" aria-busy="true">
          <span className="sr-only">Loading event</span>
          <div className="h-48 animate-pulse rounded-xl border bg-white sm:h-64" aria-hidden="true" />
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="h-56 animate-pulse rounded-xl border bg-white lg:col-span-2" aria-hidden="true" />
            <div className="h-56 animate-pulse rounded-xl border bg-white" aria-hidden="true" />
          </div>
        </div>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell title="Event">
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load this event."}
          description={isPermissionError(error) ? 'Ask a coordinator if you need access to this event.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
        <div className="mt-4">
          <Button asChild variant="outline"><Link to="/events"><ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />Back to Events</Link></Button>
        </div>
      </PageShell>
    );
  }

  if (!event) {
    return (
      <PageShell title="Event not found">
        <Card className="shadow-sm"><CardContent className="py-10 text-center text-muted-foreground">This event could not be found.</CardContent></Card>
        <Button asChild variant="outline" className="mt-4"><Link to="/events"><ArrowLeft className="mr-2 h-4 w-4" />Back to Events</Link></Button>
      </PageShell>
    );
  }

  // General residents get a registration-only view: the public event details
  // plus the register/cancel control. No internal outreach information, and no
  // create/edit actions.
  if (isResident) {
    return (
      <PageShell
        title={event.title}
        description={event.description || 'No description provided.'}
      >
        <div className="mb-4">
          <Button asChild variant="ghost" size="sm"><Link to="/events"><ArrowLeft className="mr-1 h-4 w-4" />Back to Events</Link></Button>
        </div>

        <div className="mb-4 overflow-hidden rounded-xl border shadow-sm">
          <EventCover event={event} className="h-48 sm:h-64" iconClassName="h-9 w-9" />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="shadow-sm lg:col-span-2">
            <CardContent className="p-6">
              <h3 className="mb-4 text-sm font-semibold">Event Information</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <EventLocationDetails event={event} />
                <InfoRow icon={CalendarDays} label="Date" value={event.event_date || 'No date'} />
                <InfoRow icon={Users} label="Service capacity" value={event.capacity ?? '—'} />
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600"><FileText className="h-4 w-4" /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <div className="mt-1"><StatusBadge status={event.status} /></div>
                  </div>
                </div>
                <InfoRow icon={Tag} label="Category" value={event.event_category || NO_CATEGORY_LABEL} />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardContent className="p-6">
              <EventRegistrationCard eventId={event.id} event={event} capacity={event.capacity} eventStatus={event.status} />
            </CardContent>
          </Card>
        </div>
      </PageShell>
    );
  }

  const activeInterest = interests.reduce((s, i) => s + (i.count || 0), 0);
  // AI historical snapshots are decision-support records, not rule-based
  // estimates: they carry no estimated_attendance, so the "Latest estimate"
  // figure keeps showing the calculated snapshot only.
  const latestEstimate = estimates
    .filter((s) => s.estimate_source !== 'ai_historical')
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))[0];
  const latestDecision = [...decisions].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))[0];
  const reportMap = {};
  reports.forEach((r) => { if (r.outreach_task_id) reportMap[r.outreach_task_id] = true; });
  const today = new Date().toISOString().slice(0, 10);
  const taskStatus = (t) => {
    if (t.status === 'completed') return 'completed';
    if (reportMap[t.id]) return 'submitted';
    if (t.due_date && t.due_date < today) return 'late';
    if (t.status === 'in_progress') return 'in_progress';
    return 'not_started';
  };

  return (
    <PageShell
      title={event.title}
      description={event.description || 'No description provided.'}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setOpen(true)}><Pencil className="mr-2 h-4 w-4" aria-hidden="true" />Edit Event</Button>
          <Button asChild className="bg-rose-600 hover:bg-rose-700"><Link to="/tasks"><ClipboardList className="mr-2 h-4 w-4" aria-hidden="true" />Assign Outreach Task</Link></Button>
        </div>
      }
    >
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm"><Link to="/events"><ArrowLeft className="mr-1 h-4 w-4" />Back to Events</Link></Button>
      </div>

      <div className="mb-4 overflow-hidden rounded-xl border shadow-sm">
        <EventCover event={event} className="h-48 sm:h-64" iconClassName="h-9 w-9" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="shadow-sm lg:col-span-2">
          <CardContent className="p-6">
            <h3 className="mb-4 text-sm font-semibold">Event Information</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <EventLocationDetails event={event} />
              <InfoRow icon={CalendarDays} label="Date" value={event.event_date || 'No date'} />
              <InfoRow icon={Users} label="Capacity" value={event.capacity ?? '—'} />
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600"><FileText className="h-4 w-4" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <div className="mt-1"><StatusBadge status={event.status} /></div>
                </div>
              </div>
              <InfoRow icon={Tag} label="Category" value={event.event_category || NO_CATEGORY_LABEL} />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            <h3 className="mb-4 text-sm font-semibold">Service Capacity</h3>
            <div className="flex items-end gap-2">
              <p className="text-3xl font-semibold">{event.capacity ?? '—'}</p>
              <p className="mb-1 text-xs text-muted-foreground">seats</p>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p className="flex items-center justify-between"><span className="text-muted-foreground">Active interest</span><span className="font-medium">{activeInterest}</span></p>
              {event.capacity > 0 && (
                <p className="flex items-center justify-between"><span className="text-muted-foreground">Utilisation</span><span className="font-medium">{Math.round((activeInterest / event.capacity) * 100)}%</span></p>
              )}
              <p className="flex items-center justify-between"><span className="text-muted-foreground">Latest estimate</span><span className="font-medium">{latestEstimate ? `${latestEstimate.estimated_attendance} · ${latestEstimate.confidence}` : '—'}</span></p>
            </div>
            <div className="mt-4 border-t pt-4">
              <EventRegistrationCard eventId={event.id} capacity={event.capacity} eventStatus={event.status} readOnly />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4 shadow-sm">
        <CardContent className="p-6">
          <h3 className="mb-4 text-sm font-semibold">Assigned Outreach Tasks</h3>
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600"><Inbox className="h-5 w-5" /></div>
              <p className="mt-3 text-sm text-muted-foreground">No tasks assigned to this event yet.</p>
              <Button asChild className="mt-4 bg-rose-600 hover:bg-rose-700"><Link to="/tasks"><ClipboardList className="mr-2 h-4 w-4" />Assign Outreach Task</Link></Button>
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">Due {t.due_date || '—'}</p>
                  </div>
                  <StatusBadge status={taskStatus(t)} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-4 shadow-sm">
        <CardContent className="p-6">
          <h3 className="mb-4 text-sm font-semibold">Current Outreach Status</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Tasks" value={tasks.length} />
            <Stat label="Reports" value={reports.length} />
            <Stat label="Decisions" value={decisions.length} />
          </div>
          {latestDecision && (
            <div className="mt-4 rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Latest decision</p>
              <p className="mt-1 text-sm font-medium capitalize">{latestDecision.decision_type?.replace('_', ' ')}</p>
              <p className="text-xs text-muted-foreground">{latestDecision.decision_date || 'No date'}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <EventForm open={open} onOpenChange={setOpen} initial={event} onSubmit={handleEdit} />
    </PageShell>
  );
}