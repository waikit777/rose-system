import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle, CalendarDays, Info } from 'lucide-react';
import { formatGeneratedAt } from '@/lib/aiEstimates';

const CONFIDENCE_TONE = {
  High: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  Low: 'bg-amber-50 text-amber-700 border-amber-200',
};

function Row({ label, value, strong }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={strong ? 'font-semibold' : 'font-medium'}>{value === null || value === undefined ? 'Unknown' : value}</span>
    </div>
  );
}

// The two estimates side by side: the rule-based Calculated Estimate and the AI
// historical estimate for the same target event.
export default function AiEstimateCard({ target, calc, snapshot, generatedBy }) {
  const capacity = target.capacity ?? null;
  const excess = capacity != null && snapshot.ai_base_estimate != null ? snapshot.ai_base_estimate - capacity : null;
  const highOver = capacity != null && snapshot.ai_high_estimate != null && snapshot.ai_high_estimate > capacity;
  const confidence = snapshot.ai_confidence || 'Low';

  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-medium">{target.title}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              Generated {formatGeneratedAt(snapshot.ai_generated_at)}{generatedBy ? ` by ${generatedBy}` : ''}
            </p>
          </div>
          <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-medium ${CONFIDENCE_TONE[confidence] || CONFIDENCE_TONE.Low}`}>
            Confidence: {confidence}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Calculated Estimate</p>
            {calc?.sufficient ? (
              <div className="mt-2 space-y-1.5">
                <Row label="Low" value={calc.low} />
                <Row label="Base" value={calc.base} strong />
                <Row label="High" value={calc.high} />
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Unknown — active interest is not recorded for this event.</p>
            )}
          </div>
          <div className="rounded-lg bg-rose-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">AI Historical Estimate</p>
            <div className="mt-2 space-y-1.5">
              <Row label="AI Low" value={snapshot.ai_low_estimate} />
              <Row label="AI Base" value={snapshot.ai_base_estimate} strong />
              <Row label="AI High" value={snapshot.ai_high_estimate} />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {excess != null && excess > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Capacity Risk — estimated demand exceeds the {capacity} seat capacity by {excess}
            </span>
          )}
          {highOver && !(excess > 0) && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              High estimate {snapshot.ai_high_estimate} exceeds capacity {capacity}
            </span>
          )}
          {capacity == null && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5" />No service capacity set for this event.
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}