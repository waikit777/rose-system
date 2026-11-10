import React from 'react';

// Remaining-capacity presentation for an event card. The maths mirrors the
// existing card label exactly (registered / capacity, floored at zero) and is
// only how the result is shown: the registered count stays plain text and the
// remaining count sits in a soft green pill, or a warning pill when full.
const pillTone = (remaining) => (
  remaining === 0
    ? 'border-red-200 bg-red-50 text-red-700'
    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
);

export default function RegistrationCapacity({ capacity, registered }) {
  if (capacity == null) {
    return (
      <span className="text-sm text-muted-foreground">
        {registered === 0 ? 'No registrations yet' : `${registered} registered`}
      </span>
    );
  }

  const remaining = Math.max(0, capacity - registered);

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <span className="text-muted-foreground">{registered} / {capacity} registered ·</span>
      <span
        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${pillTone(remaining)}`}
      >
        {remaining} remaining
      </span>
    </span>
  );
}