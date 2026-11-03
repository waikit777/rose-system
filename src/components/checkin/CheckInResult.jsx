import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Clock, XCircle, Ban, AlertTriangle } from 'lucide-react';

// Result of a scanned check-in: success, a repeat scan, or one of the refusal
// states. Only the minimum useful information is shown after a successful scan
// (display name, event title, check-in time).

const VARIANTS = {
  success: { title: 'Check-in successful', Icon: CheckCircle2, tone: 'border-emerald-200 bg-emerald-50', iconTone: 'text-emerald-600' },
  already_checked_in: { title: 'Already checked in', Icon: Clock, tone: 'border-amber-200 bg-amber-50', iconTone: 'text-amber-600' },
  cancelled: { title: 'Registration cancelled', Icon: Ban, tone: 'border-amber-200 bg-amber-50', iconTone: 'text-amber-600' },
  invalid: { title: 'Invalid QR code', Icon: XCircle, tone: 'border-rose-200 bg-rose-50', iconTone: 'text-rose-600' },
  invalid_state: { title: 'Check-in failed', Icon: AlertTriangle, tone: 'border-rose-200 bg-rose-50', iconTone: 'text-rose-600' },
};

const timeLabel = (iso) => {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

// How the arrival was captured. A repeat attempt reports the original check-in
// with its own time and method, which are never overwritten.
const METHOD_LABELS = { qr: 'QR scan', manual: 'Manual check-in' };

export default function CheckInResult({ result, onScanNext, nextLabel }) {
  const variant = VARIANTS[result?.result] || VARIANTS.invalid_state;
  const { Icon } = variant;
  const identified = result?.result === 'success' || result?.result === 'already_checked_in';

  return (
    <div className={`rounded-xl border p-5 ${variant.tone}`}>
      <div className="flex items-start gap-3">
        <Icon className={`h-6 w-6 shrink-0 ${variant.iconTone}`} aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold">{variant.title}</p>

          {identified ? (
            <div className="mt-2 space-y-0.5">
              <p className="text-sm font-medium">{result.display_name || 'Registered participant'}</p>
              {result.event_title && <p className="text-sm text-muted-foreground">{result.event_title}</p>}
              <p className="text-sm text-muted-foreground">
                Checked in at {timeLabel(result.checked_in_at)}
                {result.check_in_method ? ` · ${METHOD_LABELS[result.check_in_method] || result.check_in_method}` : ''}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">{result?.message}</p>
          )}
        </div>
      </div>

      {onScanNext && (
        <Button variant="outline" size="sm" className="mt-4 w-full" onClick={onScanNext}>
          {nextLabel || 'Scan next participant'}
        </Button>
      )}
    </div>
  );
}