import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { Loader2, QrCode, UserCheck, Hourglass } from 'lucide-react';
import CheckInQrDialog from '@/components/checkin/CheckInQrDialog';
import ConfirmDialog from '@/components/ConfirmDialog';
import { friendlyError } from '@/lib/formErrors';

// Event registration panel.
//
// Residents see the remaining places and their own participation state: a
// Register control while places remain, Join Waiting List once the event is
// full, and their queue position while they are waiting. Staff see the same
// totals read-only (capacity, registered, remaining, waiting list).
//
// Every figure and every decision comes from the backend — the remaining count
// is never calculated on the client for the purposes of accepting a
// registration, and a place that is taken or freed while a request is running
// is picked up by re-reading the authoritative state afterwards.
export default function EventRegistrationCard({ eventId, event, capacity, eventStatus, readOnly = false }) {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke('eventRegistration', { action: 'state', event_id: eventId });
      setState(res.data || null);
    } catch {
      setState(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [eventId]);

  const myStatus = state?.my_status || null;
  const isRegistered = myStatus === 'registered';
  const isWaitlisted = myStatus === 'waitlisted';

  const act = async (action) => {
    setBusy(true);
    try {
      const res = await base44.functions.invoke('eventRegistration', { action, event_id: eventId });
      const data = res.data || {};
      if (action === 'register') {
        toast({ title: 'Registered for this event' });
      } else if (action === 'join_waitlist') {
        if (data.my_status === 'waitlisted') {
          toast({
            title: 'You joined the waiting list',
            description: data.my_position ? `You are number ${data.my_position} in the queue.` : undefined,
          });
        } else {
          toast({ title: 'A place is available', description: 'Places opened up, so you can register now.' });
        }
      } else if (isWaitlisted) {
        toast({ title: 'You left the waiting list' });
      } else {
        toast({
          title: 'Registration cancelled',
          description: data.promoted ? 'The place went to the next person on the waiting list.' : undefined,
        });
      }
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not update registration',
        description: friendlyError(e, 'Your registration could not be updated. Please try again.'),
      });
    } finally {
      // Re-read the authoritative state: a place may have been taken or freed
      // while this request was running.
      await load();
      setBusy(false);
    }
  };

  const cap = state?.capacity ?? (capacity == null ? null : Number(capacity));
  const registered = state?.registered_count ?? 0;
  const remaining = state?.remaining ?? (cap == null ? null : Math.max(0, cap - registered));
  const full = state?.full ?? (cap != null && registered >= cap);
  const waitlistCount = state?.waitlist_count ?? 0;
  const myPosition = state?.my_position ?? null;
  const closed = state?.event_open === false || eventStatus === 'cancelled' || eventStatus === 'completed';

  return (
    <div>
      <h3 className="mb-4 text-sm font-semibold">{readOnly ? 'Registrations' : 'Event Registration'}</h3>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />Loading registration details…
        </p>
      ) : (
        <>
          <div className="space-y-2 text-sm">
            <p className="flex items-center justify-between"><span className="text-muted-foreground">Capacity</span><span className="font-medium">{cap == null ? '—' : cap}</span></p>
            <p className="flex items-center justify-between"><span className="text-muted-foreground">Registered</span><span className="font-medium">{registered}</span></p>
            <p className="flex items-center justify-between"><span className="text-muted-foreground">Remaining places</span><span className="font-medium">{remaining == null ? '—' : remaining}</span></p>
            {waitlistCount > 0 && (
              <p className="flex items-center justify-between"><span className="text-muted-foreground">Waiting list</span><span className="font-medium">{waitlistCount}</span></p>
            )}
          </div>

          {cap != null && (
            <p className="mt-3 text-xs text-muted-foreground">
              {full ? `Event Full · ${registered} / ${cap} registered` : `${registered} / ${cap} registered`}
            </p>
          )}

          {!readOnly && (
            <div className="mt-4 space-y-2">
              {closed ? (
                <p className="text-sm text-muted-foreground">Registration is closed for this event.</p>
              ) : isRegistered ? (
                <>
                  <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />Registered
                  </p>
                  <Button variant="outline" className="w-full" disabled={busy} onClick={() => setQrOpen(true)}>
                    <QrCode className="mr-2 h-4 w-4" aria-hidden="true" />Show Check-in QR
                  </Button>
                  <Button variant="outline" className="w-full" disabled={busy} onClick={() => setConfirmCancel(true)}>
                    Cancel Registration
                  </Button>
                </>
              ) : isWaitlisted ? (
                <>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                      <Hourglass className="h-4 w-4" aria-hidden="true" />You are on the waiting list.
                    </p>
                    {myPosition && <p className="mt-1 text-sm text-amber-900">Position: #{myPosition}</p>}
                    <p className="mt-1 text-xs text-amber-800">
                      You are moved to a confirmed registration automatically if a place becomes available.
                    </p>
                  </div>
                  <Button variant="outline" className="w-full" disabled={busy} onClick={() => setConfirmLeave(true)}>
                    Leave Waiting List
                  </Button>
                </>
              ) : full ? (
                <>
                  <p className="text-sm font-medium text-rose-700">Event Full</p>
                  <Button className="w-full bg-rose-600 hover:bg-rose-700" disabled={busy} onClick={() => act('join_waitlist')}>
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Join Waiting List
                  </Button>
                  {waitlistCount > 0 && (
                    <p className="text-center text-xs text-muted-foreground">
                      {waitlistCount === 1 ? '1 person is' : `${waitlistCount} people are`} already waiting.
                    </p>
                  )}
                </>
              ) : (
                <Button className="w-full bg-rose-600 hover:bg-rose-700" disabled={busy} onClick={() => act('register')}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Register for Event
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {!readOnly && (
        <CheckInQrDialog open={qrOpen} onOpenChange={setQrOpen} eventId={eventId} event={event} />
      )}

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel your registration?"
        description="You will give up your place at this event. If someone is on the waiting list, the place goes to them automatically. Registrations that have already been checked in cannot be cancelled."
        confirmLabel="Cancel Registration"
        busyLabel="Cancelling..."
        busy={busy}
        onConfirm={async () => { await act('cancel'); setConfirmCancel(false); }}
      />

      <ConfirmDialog
        open={confirmLeave}
        onOpenChange={setConfirmLeave}
        title="Leave the waiting list?"
        description="You will lose your place in the queue for this event. You can join again later while the event remains full."
        confirmLabel="Leave Waiting List"
        busyLabel="Leaving..."
        busy={busy}
        onConfirm={async () => { await act('cancel'); setConfirmLeave(false); }}
      />
    </div>
  );
}