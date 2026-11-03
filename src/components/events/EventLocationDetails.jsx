import React from 'react';
import { MapPin } from 'lucide-react';
import { NO_LOCATION_LABEL } from '@/lib/eventLocations';

// The three Event location fields on the Event Details page. Events that
// predate the new fields keep their legacy free-text location as the venue
// line and show "Not set" for the rest, so no existing information is lost.
export default function EventLocationDetails({ event }) {
  const rows = [
    ['District', event.district],
    ['Venue Type', event.venue_type],
    ['Venue', event.venue_name || event.location],
  ];

  return (
    <div className="flex items-start gap-3 sm:col-span-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600">
        <MapPin className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">Location</p>
        <dl className="mt-0.5 space-y-0.5 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-1.5">
              <dt className="shrink-0 text-muted-foreground">{label}:</dt>
              <dd className="min-w-0 break-words font-medium">{value || NO_LOCATION_LABEL}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}