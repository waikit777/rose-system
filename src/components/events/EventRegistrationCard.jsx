import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { Loader2, QrCode, UserCheck } from 'lucide-react';
import CheckInQrDialog from '@/components/checkin/CheckInQrDialog';
import ConfirmDialog from '@/components/ConfirmDialog';
import { friendlyError } from '@/lib/formErrors';

// Event registration panel.
//
// Residents see the remaining places and a Register / Cancel Registration
// control; staff see the same totals read-only (capacity, registered,
// remaining). All figures come from the backend — the remaining count is never
// calculated on the client for the purposes of accepting a registration.
export default function EventRegistrationCard({ eventId, event, capacity, eventStatus, readOnly = false }) {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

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

  const act = async (action) => {
    setBusy(true);
    try {
      await base44.functions.invoke('eventRegistration', { action, event_id: eventId });
      toast({ title: action === 'register' ? 'Registered for this event' : 'Registration cancelled' });
      await load();
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not update registration',
        description: friendlyError(e, 'Your registration could not be updated. Please try again.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const cap = state?.capacity ?? (capacity == null ? null : Number(capacity));
  const registered = state?.registered_count ?? 0;
  const remaining = state?.remaining ?? (cap == null ? null : Math.max(0, cap - registered));
  const full = state?.full ?? (cap != null && registered >= cap);
  const registered_ = state?.my_status === 'registered';
  const closed = eventStatus === 'cancelled' || eventStatus === 'completed';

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
          </div>

          {cap != null && (
            <p className="mt-3 text-xs text-muted-foreground">
              {full ? `Event Full · ${registered} / ${cap} registered` : `${registered} / ${cap} registered`}
            </p>
          )}

          {!readOnly && (
            <div className="mt-4">
              {closed ? (
                <p className="text-sm text-muted-foreground">Registration is closed for this event.</p>
              ) : registered_ ? (
                <div className="space-y-2">
                  <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                    <UserCheck className="h-4 w-4" />Registered
                  </p>
                  <Button variant="outline" className="w-full" disabled={busy} onClick={() => setQrOpen(true)}>
                    <QrCode className="mr-2 h-4 w-4" />Show Check-in QR
                  </Button>
                  <Button variant="outline" className="w-full" disabled={busy} onClick={() => setConfirmCancel(true)}>
                    Cancel Registration
                  </Button>
                </div>
              ) : full ? (
                <Button className="w-full" disabled>Event Full</Button>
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
        description="You will give up your place at this event. You can register again while places remain. Registrations that have already been checked in cannot be cancelled."
        confirmLabel="Cancel Registration"
        busyLabel="Cancelling..."
        busy={busy}
        onConfirm={async () => { await act('cancel'); setConfirmCancel(false); }}
      />
    </div>
  );
}