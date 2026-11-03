import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import QrCodeImage from '@/components/checkin/QrCodeImage';
import { NO_LOCATION_LABEL } from '@/lib/eventLocations';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';

// The resident's own event check-in QR code.
//
// The token is requested from the backend for the caller's own registration and
// cached on the device, so reopening the dialog shows the same still-valid code
// instead of issuing a new one. The token is never sent anywhere else.

const cacheKey = (eventId) => `rose_checkin_qr_${eventId}`;
const readCached = (eventId) => {
  try {
    return window.localStorage.getItem(cacheKey(eventId));
  } catch {
    return null;
  }
};
const cacheToken = (eventId, token) => {
  try {
    window.localStorage.setItem(cacheKey(eventId), token);
  } catch {
    // Storage unavailable (private mode) — the code is still shown for this visit.
  }
};

function DetailRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words text-right font-medium">{value || 'Not set'}</span>
    </div>
  );
}

export default function CheckInQrDialog({ open, onOpenChange, eventId, event }) {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open || !eventId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setState(null);
      try {
        const res = await base44.functions.invoke('eventCheckIn', {
          action: 'qr',
          event_id: eventId,
          token: readCached(eventId) || undefined,
        });
        if (cancelled) return;
        const data = res.data || {};
        if (data.token) cacheToken(eventId, data.token);
        setState(data);
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Your check-in QR code could not be loaded.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [open, eventId]);

  const checkedIn = state?.check_in_status === 'checked_in';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Event Check-in QR</DialogTitle>
          <DialogDescription>Your personal check-in code for this event.</DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />Preparing your QR code…
          </p>
        ) : error ? (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <p className="text-sm text-rose-800">{error}</p>
          </div>
        ) : checkedIn ? (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-800">Checked in</p>
              <p className="text-sm text-emerald-800">
                Your arrival for this event has already been recorded.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mx-auto w-full max-w-[240px] rounded-xl border bg-white p-4">
              {state?.token ? (
                <QrCodeImage value={state.token} className="h-auto w-full" />
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">QR code unavailable.</p>
              )}
            </div>

            <div className="space-y-1.5 rounded-xl border bg-slate-50/60 p-4">
              <DetailRow label="Event" value={event?.title || state?.event_title} />
              <DetailRow label="Date / Time" value={event?.event_date} />
              <DetailRow label="Venue" value={event?.venue_name || event?.location || NO_LOCATION_LABEL} />
              <DetailRow label="Registration" value="Registered" />
            </div>

            <p className="text-center text-sm text-muted-foreground">
              Present this QR code to the event coordinator when you arrive.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}