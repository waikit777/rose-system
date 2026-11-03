import React from 'react';
import { History } from 'lucide-react';
import { formatGeneratedAt } from '@/lib/aiEstimates';

// Every generation creates a new snapshot, so older estimates stay visible here
// instead of being overwritten.
export default function AiEstimateHistory({ snapshots, currentId }) {
  const previous = (snapshots || []).filter((s) => s.id !== currentId);
  if (!previous.length) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Previous AI estimates</p>
      <ul className="mt-2 space-y-1.5 text-xs">
        {previous.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border p-2">
            <History className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="font-medium">{formatGeneratedAt(s.ai_generated_at)}</span>
            <span className="text-muted-foreground">Low {s.ai_low_estimate} · Base {s.ai_base_estimate} · High {s.ai_high_estimate}</span>
            <span className="text-muted-foreground">Confidence {s.ai_confidence}</span>
            {s.generated_by_name && <span className="text-muted-foreground">by {s.generated_by_name}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}