import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import CheckInResult from '@/components/checkin/CheckInResult';
import { Loader2, Search } from 'lucide-react';
import { friendlyError } from '@/lib/formErrors';

// Manual check-in desk for coordinators and admins.
//
// The search runs server-side against the selected event's active registrations
// only, and returns just enough to identify the person at the desk: a display
// name, a masked email and the registration reference. Every check-in rule (role,
// event match, active registration, no duplicate check-in) is enforced by the
// backend — nothing here decides whether a check-in is allowed.

const MIN_QUERY = 2;
const FAILED = 'Check-in could not be completed. Please contact a coordinator.';
const METHOD_LABELS = { qr: 'QR scan', manual: 'Manual check-in' };

const timeLabel = (iso) => {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export default function ManualCheckInDialog({ open, onOpenChange, events, onCheckedIn }) {
  const [eventId, setEventId] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Reset the panel each time the desk is opened.
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setResults([]);
    setResult(null);
    setError(null);
  }, [open]);

  // Search as the desk types, against the selected event only.
  useEffect(() => {
    if (!open || !eventId || result) return;
    const typed = query.trim();
    if (typed.length < MIN_QUERY) {
      setResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await base44.functions.invoke('eventCheckIn', {
          action: 'manual_search',
          event_id: eventId,
          query: typed,
        });
        if (!cancelled) setResults(res.data?.results || []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [open, eventId, query, result]);

  const checkIn = async (row) => {
    setBusyId(row.registration_id);
    setError(null);
    let data;
    try {
      const res = await base44.functions.invoke('eventCheckIn', {
        action: 'manual',
        event_id: eventId,
        registration_id: row.registration_id,
      });
      data = res.data || { result: 'invalid_state', message: FAILED };
    } catch (e) {
      setBusyId(null);
      setError(friendlyError(e, FAILED));
      return;
    }
    setBusyId(null);
    setResult(data);
    if (data.result === 'success') {
      // A recorded check-in changes the event's attendance summary. A refresh
      // that fails must not turn a successful check-in into a failure.
      try {
        await onCheckedIn?.();
      } catch {
        // The summary keeps its last known figures.
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Manual Check-in</DialogTitle>
          <DialogDescription>Check in a registered participant who arrived at the desk.</DialogDescription>
        </DialogHeader>

        {result ? (
          <CheckInResult result={result} nextLabel="Check in someone else" onScanNext={() => setResult(null)} />
        ) : (
          <div className="space-y-4">
            <div>
              <Label>Event</Label>
              <Select
                value={eventId}
                onValueChange={(v) => { setEventId(v); setQuery(''); setResults([]); setError(null); }}
              >
                <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
                <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            {!eventId ? (
              <p className="text-sm text-muted-foreground">Select the event the participant is attending.</p>
            ) : (
              <>
                <div>
                  <Label htmlFor="manual-checkin-search">Find a registered participant</Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="manual-checkin-search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Name, email or registration reference"
                      className="pl-8"
                      autoComplete="off"
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Type at least {MIN_QUERY} characters. Only this event's registrations are searched.
                  </p>
                </div>

                {error && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}

                <div className="space-y-2">
                  {searching && (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />Searching…
                    </p>
                  )}
                  {!searching && query.trim().length >= MIN_QUERY && results.length === 0 && (
                    <p className="text-sm text-muted-foreground">No matching registration for this event.</p>
                  )}
                  {results.map((row) => {
                    const checkedIn = row.check_in_status === 'checked_in';
                    return (
                      <div key={row.registration_id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{row.display_name || 'Registered participant'}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {row.email_masked || 'No email on record'} · Ref {row.reference}
                          </p>
                          {checkedIn && (
                            <p className="mt-0.5 text-xs font-medium text-amber-700">
                              Already checked in · {METHOD_LABELS[row.check_in_method] || 'Recorded'} · {timeLabel(row.checked_in_at)}
                            </p>
                          )}
                        </div>
                        <Button size="sm" disabled={checkedIn || busyId === row.registration_id} onClick={() => checkIn(row)}>
                          {busyId === row.registration_id
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : checkedIn ? 'Checked in' : 'Check in'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}