import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from '@/components/ui/use-toast';
import PageShell from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StatusBadge from '@/components/StatusBadge';
import InterestForm from '@/components/interest/InterestForm';
import ConfirmDialog from '@/components/ConfirmDialog';
import { friendlyError } from '@/lib/formErrors';
import { isPermissionError } from '@/lib/loadErrors';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { Plus, Trash2, ThumbsUp, Megaphone, CalendarDays, Inbox, Hash, FilterX } from 'lucide-react';

const STATUSES = ['Active', 'Cancelled', 'Corrected', 'Possible Duplicate'];

const codedRef = (i) => i.reference_code || ('INT-' + String(i.id || '').slice(-6).toUpperCase());

const sumKnown = (recs, field) => {
  const known = recs.map((r) => r[field]).filter((v) => v !== null && v !== undefined && v !== '');
  if (known.length === 0) return null;
  return known.reduce((s, v) => s + Number(v), 0);
};

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="flex items-center gap-3 p-4">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone}`}><Icon className="h-5 w-5" /></div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function InterestRecords() {
  const [events, setEvents] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({ event: 'all', status: 'all' });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventRes, interestRes] = await Promise.all([
        base44.functions.invoke('supabaseData', { entity: 'event', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'interest_record', action: 'list' }),
      ]);
      setEvents(eventRes.data?.items || []);
      setItems(interestRes.data?.items || []);
    } catch (e) {
      setError(e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const eventTitle = (id) => events.find((e) => e.id === id)?.title || 'Unknown';
  const fmtDate = (d) => (d ? String(d).slice(0, 10) : 'Unknown');
  const na = (v) => (v === null || v === undefined ? 'Unknown' : v);

  // A failed save is thrown back to the form, which shows it next to the submit
  // button and keeps everything the user entered.
  const handleSubmit = async (payload) => {
    await base44.functions.invoke('supabaseData', { entity: 'interest_record', action: 'create', data: payload });
    toast({ title: 'Interest record added', description: 'The coded record is now listed against its event.' });
    setOpen(false);
    await load();
  };

  // Deleting an interest record is permanent, so it always goes through a
  // confirmation.
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await base44.functions.invoke('supabaseData', { entity: 'interest_record', action: 'delete', id: deleteTarget.id });
      toast({ title: 'Interest record deleted' });
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not delete record',
        description: friendlyError(e, 'The interest record could not be deleted. Please try again.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = items.filter((i) => {
    if (filters.event !== 'all' && i.event_id !== filters.event) return false;
    if (filters.status !== 'all' && i.status !== filters.status) return false;
    return true;
  });

  const activeInterestRecs = items.filter((i) => i.status === 'Active' || i.status === 'Corrected');
  const activeInterest = sumKnown(activeInterestRecs, 'confirmed_interest');
  const promotionalReach = sumKnown(items.filter((i) => i.status !== 'Possible Duplicate'), 'promotional_reach');
  const cancelledRecords = items.filter((i) => i.status === 'Cancelled').length;
  const possibleDuplicates = items.filter((i) => i.status === 'Possible Duplicate').length;

  if (error) {
    return (
      <PageShell title="Interest Records" description="Track confirmed community interest recorded against events using coded references.">
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the interest records."}
          description={isPermissionError(error) ? 'Ask a coordinator if you need access to interest records.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Interest Records"
      description="Track confirmed community interest recorded against events using coded references."
      actions={<Button onClick={() => setOpen(true)} className="bg-rose-600 hover:bg-rose-700"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Add Interest Record</Button>}
    >
      {loading ? (
        <SkeletonGrid count={4} height="h-[76px]" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" label="Loading interest figures" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={ThumbsUp} label="Active Interest" value={na(activeInterest)} tone="bg-emerald-50 text-emerald-700" />
          <Stat icon={Megaphone} label="Promotional Reach" value={na(promotionalReach)} tone="bg-blue-50 text-blue-700" />
          <Stat icon={CalendarDays} label="Cancelled Records" value={cancelledRecords} tone="bg-slate-100 text-slate-600" />
          <Stat icon={Hash} label="Possible Duplicates" value={possibleDuplicates} tone="bg-amber-50 text-amber-700" />
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Select value={filters.event} onValueChange={(v) => setFilters((f) => ({ ...f, event: v }))}>
          <SelectTrigger aria-label="Filter interest records by event"><SelectValue placeholder="All events" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All events</SelectItem>
            {events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filters.status} onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}>
          <SelectTrigger aria-label="Filter interest records by status"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <SkeletonGrid count={4} height="h-40" className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" label="Loading interest records" />
      ) : filtered.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={Inbox}
          title={items.length === 0 ? 'No interest records yet.' : 'No interest records match the current filters.'}
          description={items.length === 0 ? 'Record interest from community outreach to get started.' : 'Try a different event or status.'}
          action={items.length === 0
            ? <Button onClick={() => setOpen(true)} className="bg-rose-600 hover:bg-rose-700"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Add Interest Record</Button>
            : <Button variant="outline" onClick={() => setFilters({ event: 'all', status: 'all' })}><FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters</Button>}
        />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((i) => (
            <Card key={i.id} className="flex flex-col shadow-sm">
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 font-mono text-xs text-muted-foreground"><Hash className="h-3 w-3" />{codedRef(i)}</p>
                    <h3 className="mt-1 font-medium leading-snug break-words">{eventTitle(i.event_id)}</h3>
                  </div>
                  <StatusBadge status={i.status} />
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <p className="flex items-center gap-2 text-muted-foreground"><ThumbsUp className="h-4 w-4" />Confirmed interest <span className="ml-auto font-medium text-foreground">{i.confirmed_interest == null ? 'Unknown' : i.confirmed_interest}</span></p>
                  <p className="flex items-center gap-2 text-muted-foreground"><Megaphone className="h-4 w-4" />Promotional reach <span className="ml-auto font-medium text-foreground">{i.promotional_reach == null ? 'Unknown' : i.promotional_reach}</span></p>
                  <p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="h-4 w-4" />Recorded <span className="ml-auto font-medium text-foreground">{fmtDate(i.recorded_date)}</span></p>
                </div>
                {i.notes && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{i.notes}</p>}
                <div className="mt-5 flex justify-end pt-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete interest record ${codedRef(i)}`}
                    className="text-rose-600 hover:text-rose-700"
                    onClick={() => setDeleteTarget(i)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <InterestForm open={open} onOpenChange={setOpen} events={events} onSubmit={handleSubmit} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Delete this interest record?"
        description={deleteTarget
          ? `Record ${codedRef(deleteTarget)} for ${eventTitle(deleteTarget.event_id)} will be permanently deleted and will no longer count towards active interest. This cannot be undone.`
          : ''}
        confirmLabel="Delete Record"
        busy={deleting}
        onConfirm={confirmDelete}
      />
    </PageShell>
  );
}