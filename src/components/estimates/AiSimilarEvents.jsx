import React from 'react';

// The historical evidence behind an AI estimate: event-level facts only, so the
// reasoning stays explainable without exposing any participant information.
export default function AiSimilarEvents({ events }) {
  if (!events?.length) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Similar Historical Events Used</p>
      <ul className="mt-2 space-y-2">
        {events.map((e) => (
          <li key={e.event_id || e.title} className="rounded-lg border p-3">
            <p className="text-sm font-medium">{e.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[e.event_category, e.district, e.venue_type, e.venue_name].filter(Boolean).join(' · ')}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
              <span>Capacity: {e.capacity ?? 'Unknown'}</span>
              <span>Actual Attendance: {e.actual_attendance ?? 'Unknown'}</span>
              {e.event_date && <span>Event date: {String(e.event_date).slice(0, 10)}</span>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}