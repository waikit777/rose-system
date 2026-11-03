import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Activity, QrCode, UserCheck, Footprints } from 'lucide-react';

// Recent check-in activity: the latest arrivals for the events, how each one was
// recorded and which staff member recorded it.
//
// Coordinator/admin only — the server refuses the request for every other role,
// so a researcher never sees individual check-in or walk-in identity. The items
// arrive already assembled, with participant labels only (never emails).

const KINDS = {
  qr: { label: 'QR', Icon: QrCode, className: 'bg-blue-50 text-blue-700 border-blue-200' },
  manual: { label: 'Manual', Icon: UserCheck, className: 'bg-violet-50 text-violet-700 border-violet-200' },
  walk_in: { label: 'Walk-in', Icon: Footprints, className: 'bg-amber-50 text-amber-700 border-amber-200' },
};

export const activityTimeLabel = (iso) => {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export default function RecentActivity({ items }) {
  const list = items || [];
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-rose-600" aria-hidden="true" />
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Recent check-in activity</h3>
        </div>

        {list.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No check-ins or walk-ins recorded yet.</p>
        ) : (
          <ul className="mt-2 divide-y">
            {list.map((item, index) => {
              const kind = KINDS[item.kind] || KINDS.qr;
              const Icon = kind.Icon;
              return (
                <li key={`${item.kind}-${item.at}-${index}`} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-muted-foreground"> — {kind.label} — {activityTimeLabel(item.at)}</span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.event_title || 'Event'}
                      {item.recorded_by ? ` · recorded by ${item.recorded_by}` : ''}
                    </p>
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${kind.className}`}>
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    {kind.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}