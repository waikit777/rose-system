import React, { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ConfirmDialog from '@/components/ConfirmDialog';
import { friendlyError } from '@/lib/formErrors';
import { AlertTriangle, Loader2, Footprints } from 'lucide-react';

// Walk-in desk for coordinators and admins.
//
// A walk-in is a person who arrived without registering. Each arrival is stored
// as its own record — never as a registration — so individual entries are
// preserved and can be cancelled one by one. The recording staff member and the
// timestamp are filled in by the backend from the authenticated session.
//
// When the typed name clearly matches an existing registration for the event, the
// coordinator is warned to use Manual Check-in instead; the entry is never
// converted automatically.

const MIN_NAME = 2;
const MATCH_WARNING = 'This person appears to have an existing registration. Use Manual Check-in instead.';

const timeLabel = (iso) => {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export default function WalkInDialog({ open, onOpenChange, events, onChanged }) {
  const [eventId, setEventId] = useState('');
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [match, setMatch] = useState(null);
  const [error, setError] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const load = useCallback(async (id) => {
    if (!id) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await base44.functions.invoke('eventWalkins', { action: 'list', event_id: id });
      setItems(res.data?.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setName('');
    setNotes('');
    setMatch(null);
    setError(null);
    load(eventId);
  }, [open, eventId, load]);

  // Warn before saving when the entered name matches a registered attendee of
  // the same event. Only an exact, case-insensitive name match counts — nothing
  // is guessed from partial or similar names.
  useEffect(() => {
    if (!open || !eventId) return;
    const typed = name.trim();
    if (typed.length < MIN_NAME) {
      setMatch(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await base44.functions.invoke('eventCheckIn', {
          action: 'manual_search',
          event_id: eventId,
          query: typed,
        });
        const exact = (res.data?.results || []).find(
          (r) => (r.display_name || '').trim().toLowerCase() === typed.toLowerCase()
        );
        if (!cancelled) setMatch(exact || null);
      } catch {
        if (!cancelled) setMatch(null);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [open, eventId, name]);

  const submit = async (event) => {
    event.preventDefault();
    if (!eventId || saving) return;
    setSaving(true);
    setError(null);
    try {
      await base44.functions.invoke('eventWalkins', {
        action: 'add',
        event_id: eventId,
        display_name: name.trim() || null,
        notes: notes.trim() || null,
      });
      setName('');
      setNotes('');
      setMatch(null);
      await load(eventId);
      try {
        await onChanged?.();
      } catch {
        // The attendance figures keep their last known values.
      }
    } catch (e) {
      setError(friendlyError(e, 'The walk-in could not be recorded. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  // Correcting an accidental entry cancels it; the original record is kept.
  const cancel = async (id) => {
    setBusyId(id);
    setError(null);
    try {
      await base44.functions.invoke('eventWalkins', { action: 'cancel', id });
      await load(eventId);
      try {
        await onChanged?.();
      } catch {
        // The attendance figures keep their last known values.
      }
    } catch (e) {
      setError(friendlyError(e, 'The walk-in could not be cancelled.'));
    } finally {
      setBusyId(null);
      setCancelTarget(null);
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Walk-ins</DialogTitle>
          <DialogDescription>Record anyone who arrived without registering, and correct a mistaken entry.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Event</Label>
            <Select
              value={eventId}
              onValueChange={(v) => { setEventId(v); setName(''); setNotes(''); setMatch(null); setError(null); }}
            >
              <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
              <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          {!eventId ? (
            <p className="text-sm text-muted-foreground">Select the event the walk-in arrived at.</p>
          ) : (
            <>
              <form className="space-y-3 border-t pt-4" onSubmit={submit}>
                <div>
                  <Label htmlFor="walkin-name">Display name (optional)</Label>
                  <Input
                    id="walkin-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Leave blank for an unnamed walk-in"
                    autoComplete="off"
                  />
                </div>
                <div>
                  <Label htmlFor="walkin-notes">Notes (optional)</Label>
                  <Textarea id="walkin-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
                </div>
                {match && (
                  <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{MATCH_WARNING}</span>
                  </p>
                )}
                {error && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
                <Button type="submit" disabled={saving} className="w-full bg-rose-600 hover:bg-rose-700">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Footprints className="mr-2 h-4 w-4" />}
                  Record walk-in
                </Button>
              </form>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Walk-ins recorded</p>
                  {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                </div>
                {!loading && items.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">No walk-ins recorded for this event yet.</p>
                ) : (
                  <ul className="mt-2 divide-y">
                    {items.map((item) => {
                      const cancelled = item.status === 'cancelled';
                      return (
                        <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                          <div className="min-w-0">
                            <p className={`truncate text-sm ${cancelled ? 'text-muted-foreground line-through' : 'font-medium'}`}>
                              {item.display_name || 'Unnamed walk-in'}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {timeLabel(item.recorded_at)}{cancelled ? ' · cancelled' : ''}{item.notes ? ` · ${item.notes}` : ''}
                            </p>
                          </div>
                          {!cancelled && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busyId === item.id}
                              onClick={() => setCancelTarget(item)}
                              aria-label={`Cancel walk-in ${item.display_name || 'unnamed'}`}
                            >
                              {busyId === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cancel'}
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      open={!!cancelTarget}
      onOpenChange={(o) => { if (!o) setCancelTarget(null); }}
      title="Cancel this walk-in?"
      description={cancelTarget
        ? `"${cancelTarget.display_name || 'Unnamed walk-in'}" will no longer count towards this event's arrivals. The entry is kept in the record as cancelled.`
        : ''}
      confirmLabel="Cancel Walk-in"
      busyLabel="Cancelling..."
      busy={!!busyId}
      onConfirm={() => cancel(cancelTarget.id)}
    />
    </>
  );
}