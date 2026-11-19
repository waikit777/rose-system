import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { toast } from '@/components/ui/use-toast';
import PageShell from '@/components/PageShell';
import SummaryCard from '@/components/dashboard/SummaryCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DecisionBadge from '@/components/decisions/DecisionBadge';
import DecisionForm from '@/components/decisions/DecisionForm';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { decisionLabel, STANDARD_ACTIONS } from '@/lib/decisions';
import { userDisplayName } from '@/lib/userName';
import { friendlyError } from '@/lib/formErrors';
import { isPermissionError } from '@/lib/loadErrors';
import {
  Plus, Inbox, User, CalendarDays, Clock, BadgeCheck, AlertTriangle,
  ArrowRight, TrendingUp, TrendingDown, Pause, Pencil, Trash2, FilterX,
} from 'lucide-react';

const STALE_DAYS = 14;

const ACTION_CARDS = [
  { label: 'Continue Outreach', icon: ArrowRight, iconClass: 'bg-emerald-100 text-emerald-600' },
  { label: 'Increase Outreach', icon: TrendingUp, iconClass: 'bg-blue-100 text-blue-600' },
  { label: 'Reduce Outreach', icon: TrendingDown, iconClass: 'bg-amber-100 text-amber-600' },
  { label: 'Pause Outreach', icon: Pause, iconClass: 'bg-rose-100 text-rose-600' },
  { label: 'Review Later', icon: Clock, iconClass: 'bg-slate-100 text-slate-600' },
];

function Field({ icon: Icon, label, value, muted }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-sm font-medium ${muted ? 'text-muted-foreground italic' : ''}`}>{value}</p>
      </div>
    </div>
  );
}

function ReviewBadge({ cat }) {
  if (cat === 'current')
    return <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"><BadgeCheck className="h-3 w-3" />Current</span>;
  if (cat === 'needs_review')
    return <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700"><AlertTriangle className="h-3 w-3" />Needs review</span>;
  return <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"><Clock className="h-3 w-3" />Previous</span>;
}

export default function Decisions() {
  const { user } = useAuth();
  const isCoordinator = user?.role === 'coordinator' || user?.role === 'admin';
  const canAcknowledge = user?.role === 'community_leader' || user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({ event: 'all', type: 'all', review: 'all' });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [decRes, eventRes] = await Promise.all([
        base44.functions.invoke('supabaseData', { entity: 'outreach_decision', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'event', action: 'list' }),
      ]);
      setItems(decRes.data?.items || []);
      setEvents(eventRes.data?.items || []);
      if (isCoordinator) {
        try {
          const r = await base44.functions.invoke('listAssignees', {});
          setAssignees(r.data?.assignees || []);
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

  const eventTitle = (id) => events.find((e) => e.id === id)?.title || '—';
  const personName = (id) => { const a = assignees.find((x) => x.id === id); if (a) return userDisplayName(a); return id === user?.id ? userDisplayName(user) : 'Coordinator'; };
  const fmtDate = (d) => (d ? String(d).slice(0, 10) : '—');

  const latestByEvent = {};
  items.forEach((d) => {
    const cur = latestByEvent[d.event_id];
    const newer = (d.decision_date || '') > (cur?.decision_date || '') ||
      ((d.decision_date || '') === (cur?.decision_date || '') && (d.created_at || '') > (cur?.created_at || ''));
    if (!cur || newer) latestByEvent[d.event_id] = d;
  });

  const isStale = (d) => {
    if (!d?.decision_date) return true;
    return (Date.now() - new Date(d.decision_date).getTime()) / 86400000 > STALE_DAYS;
  };
  const category = (d) => {
    if (latestByEvent[d.event_id]?.id !== d.id) return 'previous';
    return isStale(d) ? 'needs_review' : 'current';
  };
  const labelOf = (d) => decisionLabel(d.decision_type);

  const counts = STANDARD_ACTIONS.reduce((acc, l) => { acc[l] = 0; return acc; }, {});
  items.forEach((d) => { counts[labelOf(d)] = (counts[labelOf(d)] || 0) + 1; });

  const filtered = items.filter((d) => {
    if (filters.event !== 'all' && d.event_id !== filters.event) return false;
    if (filters.type !== 'all' && labelOf(d) !== filters.type) return false;
    if (filters.review !== 'all' && category(d) !== filters.review) return false;
    return true;
  });
  const sorted = [...filtered].sort((a, b) => (b.decision_date || '').localeCompare(a.decision_date || ''));

  const handleSubmit = async (payload) => {
    const data = { ...payload, decided_by_id: user.id };
    try {
      if (editing?.id) await base44.functions.invoke('supabaseData', { entity: 'outreach_decision', action: 'update', id: editing.id, data });
      else await base44.functions.invoke('supabaseData', { entity: 'outreach_decision', action: 'create', data });
      toast({ title: editing?.id ? 'Decision updated' : 'Decision recorded', description: `${decisionLabel(payload.decision_type)} — ${events.find((e) => e.id === payload.event_id)?.title || 'event'}` });
      setOpen(false); setEditing(null); await load();
    } catch (e) {
      toast({ title: 'Could not save decision', description: friendlyError(e, 'The decision could not be saved. Please try again.'), variant: 'destructive' });
    }
  };
  // Deleting a decision is permanent, so it goes through a confirmation.
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_decision', action: 'delete', id: deleteTarget.id });
      toast({ title: 'Decision deleted' });
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast({ title: 'Could not delete decision', description: friendlyError(e, 'The decision could not be deleted. Please try again.'), variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  };
  const acknowledge = async (id) => {
    try {
      await base44.functions.invoke('supabaseData', { entity: 'outreach_decision', action: 'acknowledge', id });
      toast({ title: 'Decision acknowledged', description: 'The updated outreach instructions are confirmed.' }); await load();
    } catch (e) {
      toast({ title: 'Could not acknowledge', description: friendlyError(e, 'The decision could not be acknowledged. Please try again.'), variant: 'destructive' });
    }
  };

  const hasFilters = filters.event !== 'all' || filters.type !== 'all' || filters.review !== 'all';
  const clearFilters = () => setFilters({ event: 'all', type: 'all', review: 'all' });

  if (error) {
    return (
      <PageShell title="Outreach Decisions" description="A clear log of outreach decisions and their review status.">
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the outreach decisions."}
          description={isPermissionError(error) ? 'Ask a coordinator if you need access to decisions.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Outreach Decisions"
      description={isCoordinator ? 'A clear log of outreach decisions. The coordinator owns every decision.' : 'Decisions made by coordinators affecting your events.'}
      actions={isCoordinator && <Button onClick={() => { setEditing(null); setOpen(true); }} className="bg-rose-600 hover:bg-rose-700"><Plus className="h-4 w-4 mr-2" />Record Decision</Button>}
    >
      {loading ? (
        <SkeletonGrid count={5} height="h-24" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" label="Loading decision summary" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {ACTION_CARDS.map((c) => (
            <SummaryCard key={c.label} icon={c.icon} iconClass={c.iconClass} label={c.label} value={counts[c.label] || 0} />
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Select value={filters.event} onValueChange={(v) => setFilters((f) => ({ ...f, event: v }))}>
          <SelectTrigger aria-label="Filter decisions by event"><SelectValue placeholder="All events" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All events</SelectItem>
            {events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filters.type} onValueChange={(v) => setFilters((f) => ({ ...f, type: v }))}>
          <SelectTrigger aria-label="Filter decisions by action"><SelectValue placeholder="All actions" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actions</SelectItem>
            {STANDARD_ACTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filters.review} onValueChange={(v) => setFilters((f) => ({ ...f, review: v }))}>
          <SelectTrigger aria-label="Filter decisions by review status"><SelectValue placeholder="All review statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All review statuses</SelectItem>
            <SelectItem value="current">Current</SelectItem>
            <SelectItem value="needs_review">Needs review</SelectItem>
            <SelectItem value="previous">Previous</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-40 rounded-xl bg-white shadow-sm animate-pulse" />)}</div>
      ) : sorted.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={Inbox}
          title={items.length === 0 ? 'No coordinator decisions recorded.' : 'No decisions match the current filters.'}
          description={items.length === 0
            ? (isCoordinator ? 'Record a decision to keep the outreach log complete.' : 'Decisions made by coordinators will appear here.')
            : 'Try a different event, action or review status.'}
          action={items.length === 0
            ? (isCoordinator && <Button onClick={() => { setEditing(null); setOpen(true); }} className="bg-rose-600 hover:bg-rose-700"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Record Decision</Button>)
            : (hasFilters && <Button variant="outline" onClick={clearFilters}><FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters</Button>)}
        />
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {sorted.map((d) => {
            const cat = category(d);
            return (
              <Card key={d.id} className="flex flex-col shadow-sm">
                <CardContent className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-medium">{eventTitle(d.event_id)}</h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <DecisionBadge label={labelOf(d)} />
                        <ReviewBadge cat={cat} />
                      </div>
                    </div>
                  </div>

                  {d.rationale && <p className="mt-3 text-sm text-muted-foreground">{d.rationale}</p>}

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Field icon={User} label="Responsible person" value={personName(d.responsible_person_id || d.decided_by_id)} />
                    <Field icon={CalendarDays} label="Decision date" value={fmtDate(d.decision_date)} />
                    <Field icon={Clock} label="Review date" value={fmtDate(d.review_date)} muted={!d.review_date} />
                    <Field icon={BadgeCheck} label="Acknowledgement" value={d.acknowledgement_status === 'acknowledged' ? `Acknowledged by ${personName(d.acknowledged_by_id)}` : 'Pending acknowledgement'} muted={d.acknowledgement_status !== 'acknowledged'} />
                  </div>

                  <div className="mt-5 flex flex-wrap justify-end gap-3 pt-1">
                    {d.acknowledgement_status !== 'acknowledged' && canAcknowledge && (
                      <Button variant="outline" size="sm" onClick={() => acknowledge(d.id)}><BadgeCheck className="h-4 w-4 mr-1" />Acknowledge</Button>
                    )}
                    {isCoordinator && (
                      <>
                        <Button variant="outline" size="icon" aria-label={`Edit decision for ${eventTitle(d.event_id)}`} onClick={() => { setEditing(d); setOpen(true); }}><Pencil className="h-4 w-4" aria-hidden="true" /></Button>
                        <Button variant="outline" size="icon" aria-label={`Delete decision for ${eventTitle(d.event_id)}`} onClick={() => setDeleteTarget(d)}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {isCoordinator && (
        <DecisionForm open={open} onOpenChange={setOpen} events={events} assignees={assignees} initial={editing} onSubmit={handleSubmit} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Delete this decision?"
        description={deleteTarget
          ? `The ${labelOf(deleteTarget)} decision for "${eventTitle(deleteTarget.event_id)}" will be permanently deleted from the outreach log. This cannot be undone.`
          : ''}
        confirmLabel="Delete Decision"
        busy={deleting}
        onConfirm={confirmDelete}
      />
    </PageShell>
  );
}