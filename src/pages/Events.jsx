import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageShell from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import StatusBadge from '@/components/StatusBadge';
import EventForm from '@/components/events/EventForm';
import EventCategoryBadge from '@/components/events/EventCategoryBadge';
import EventCover from '@/components/events/EventCover';
import RegistrationCapacity from '@/components/events/RegistrationCapacity';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EVENT_CATEGORIES } from '@/lib/eventCategories';
import { HK_DISTRICTS, VENUE_TYPES, NO_LOCATION_LABEL } from '@/lib/eventLocations';
import { userDisplayName } from '@/lib/userName';
import { useToast } from '@/components/ui/use-toast';
import { friendlyError } from '@/lib/formErrors';
import { isPermissionError } from '@/lib/loadErrors';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { Plus, Pencil, Trash2, MapPin, Users, CalendarDays, Eye, Inbox, UserCheck, FilterX } from 'lucide-react';

export default function Events() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isCoordinator = user?.role === 'coordinator' || user?.role === 'admin';
  const isResident = user?.role === 'user';
  const [items, setItems] = useState([]);
  const [regCounts, setRegCounts] = useState({});
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [venueTypeFilter, setVenueTypeFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke('supabaseData', { entity: 'event', action: 'list' });
      setItems(res.data?.items || []);
      try {
        const rc = await base44.functions.invoke('eventRegistration', { action: 'counts' });
        setRegCounts(rc.data?.counts || {});
      } catch { setRegCounts({}); }
      if (isCoordinator) {
        try {
          const a = await base44.functions.invoke('listAssignees', {});
          setAssignees(a.data?.assignees || []);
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

  const leaderNames = (ids) => (ids || []).map((id) => { const a = assignees.find((x) => x.id === id); return a ? userDisplayName(a) : null; }).filter(Boolean);
  const fmtDate = (d) => (d ? String(d).slice(0, 10) : '—');

  // Aggregate registration totals only — never participant identities.

  // Category, District and Venue Type filters combine with each other.
  const visible = items.filter((e) =>
    (categoryFilter === 'all' || (e.event_category || '') === categoryFilter)
    && (districtFilter === 'all' || e.district === districtFilter)
    && (venueTypeFilter === 'all' || e.venue_type === venueTypeFilter)
  );

  const hasFilters = categoryFilter !== 'all' || districtFilter !== 'all' || venueTypeFilter !== 'all';
  const clearFilters = () => { setCategoryFilter('all'); setDistrictFilter('all'); setVenueTypeFilter('all'); };

  const openNew = () => { setEditEvent(null); setOpen(true); };
  const openEdit = (e) => { setEditEvent(e); setOpen(true); };

  const handleSubmit = async (payload) => {
    if (editEvent) {
      await base44.functions.invoke('supabaseData', { entity: 'event', action: 'update', id: editEvent.id, data: payload });
      toast({ title: 'Event updated', description: 'Your changes have been saved.' });
    } else {
      await base44.functions.invoke('supabaseData', { entity: 'event', action: 'create', data: payload });
      toast({ title: 'Event created', description: 'The new event is now listed.' });
    }
    setOpen(false);
    await load();
  };

  // Deleting an event is permanent, so it always goes through a confirmation.
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await base44.functions.invoke('supabaseData', { entity: 'event', action: 'delete', id: deleteTarget.id });
      toast({ title: 'Event deleted', description: `"${deleteTarget.title}" has been removed.` });
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not delete event',
        description: friendlyError(e, 'The event could not be deleted. Please try again.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageShell
      title="Events"
      description="Create and manage community outreach events and their service capacity."
      actions={isCoordinator && <Button onClick={openNew} className="bg-rose-600 hover:bg-rose-700"><Plus className="h-4 w-4 mr-2" />Create Event</Button>}
    >
      {loading ? (
        <SkeletonGrid count={6} height="h-44" label="Loading events" />
      ) : error ? (
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the events."}
          description={isPermissionError(error) ? 'Ask a coordinator or administrator if you need access to events.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No events found."
          description={isCoordinator ? 'Create your first event to begin planning outreach and capacity.' : 'No events have been published yet.'}
          action={isCoordinator && <Button onClick={openNew} className="bg-rose-600 hover:bg-rose-700"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Create Event</Button>}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-56" aria-label="Filter events by category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {EVENT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={districtFilter} onValueChange={setDistrictFilter}>
              <SelectTrigger className="w-full sm:w-52" aria-label="Filter events by district">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Districts</SelectItem>
                {HK_DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={venueTypeFilter} onValueChange={setVenueTypeFilter}>
              <SelectTrigger className="w-full sm:w-52" aria-label="Filter events by venue type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Venue Types</SelectItem>
                {VENUE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters} className="w-full sm:w-auto">
                <FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters
              </Button>
            )}
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No events match the current filters."
              description="Try a different category, district or venue type."
              action={<Button variant="outline" onClick={clearFilters}><FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters</Button>}
            />
          ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((e) => {
            const leaders = leaderNames(e.community_leader_ids);
            return (
              <Card key={e.id} className="flex flex-col overflow-hidden shadow-sm">
                <EventCover event={e} className="h-40" />
                <CardContent className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-medium leading-snug break-words">{e.title}</h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarDays className="h-3.5 w-3.5" />{e.event_date || 'No date'}
                        </p>
                        <EventCategoryBadge category={e.event_category} />
                      </div>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="break-words font-medium text-foreground">{e.venue_name || e.location || 'No location'}</p>
                        <p className="text-xs">{[e.district, e.venue_type].filter(Boolean).join(' · ') || NO_LOCATION_LABEL}</p>
                      </div>
                    </div>
                    <p className="flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4" />Capacity {e.capacity ?? '—'}</p>
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <UserCheck className="mt-0.5 h-4 w-4 shrink-0" />
                      <RegistrationCapacity capacity={e.capacity} registered={regCounts[e.id] || 0} />
                    </div>
                    {!isResident && leaders.length > 0 && (
                      <p className="flex items-center gap-2 text-muted-foreground"><UserCheck className="h-4 w-4" />{leaders.join(', ')}</p>
                    )}
                  </div>
                  {e.updated_at && <p className="mt-3 text-xs text-muted-foreground">Updated {fmtDate(e.updated_at)}</p>}
                  <div className="mt-4 flex flex-wrap gap-2 pt-1">
                    <Button asChild variant="outline" size="sm"><Link to={`/events/${e.id}`}><Eye className="mr-1 h-4 w-4" />View</Link></Button>
                    {isCoordinator && <Button variant="outline" size="sm" onClick={() => openEdit(e)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>}
                    {isCoordinator && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-rose-600 hover:text-rose-700"
                        aria-label={`Delete event ${e.title}`}
                        onClick={() => setDeleteTarget(e)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
          )}
        </>
      )}

      {isCoordinator && (
        <EventForm open={open} onOpenChange={setOpen} initial={editEvent} assignees={assignees} onSubmit={handleSubmit} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Delete this event?"
        description={deleteTarget
          ? `"${deleteTarget.title}" and its event details will be permanently deleted. This cannot be undone.`
          : ''}
        confirmLabel="Delete Event"
        busy={deleting}
        onConfirm={confirmDelete}
      />
    </PageShell>
  );
}