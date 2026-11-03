import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Lightbulb, Info } from 'lucide-react';
import AiSimilarEvents from './AiSimilarEvents';
import AiEstimateHistory from './AiEstimateHistory';

export default function AiEstimateReasoning({ snapshot, history }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-4 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Why this estimate?</p>
          <p className="mt-2 flex items-start gap-2 text-sm">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <span>{snapshot.ai_reasoning_summary || 'No reasoning was returned with this estimate.'}</span>
          </p>
        </div>

        <AiSimilarEvents events={snapshot.similar_events_used} />

        <AiEstimateHistory snapshots={history} currentId={snapshot.id} />

        <p className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          AI estimates are provided as decision-support guidance only. The Coordinator remains responsible for the final outreach decision.
        </p>
      </CardContent>
    </Card>
  );
}