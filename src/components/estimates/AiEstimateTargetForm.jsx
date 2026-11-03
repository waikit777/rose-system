import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Loader2, Sparkles } from 'lucide-react';

export default function AiEstimateTargetForm({ events, targetId, onTargetChange, missing, hasEstimate, busy, onGenerate }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <Label htmlFor="ai-target-event">Target event</Label>
            <Select value={targetId} onValueChange={onTargetChange}>
              <SelectTrigger id="ai-target-event" aria-label="Select the event to generate an AI estimate for">
                <SelectValue placeholder="Select an upcoming event" />
              </SelectTrigger>
              <SelectContent>
                {events.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.title} · {e.event_date || 'No date'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={onGenerate}
            disabled={busy || !targetId || missing.length > 0}
            aria-label={hasEstimate ? 'Regenerate AI estimate' : 'Generate AI estimate'}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? 'Generating…' : hasEstimate ? 'Regenerate AI Estimate' : 'Generate AI Estimate'}
          </Button>
        </div>

        {missing.length > 0 && (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              More event information is required before an AI estimate can be generated. Missing: {missing.join(', ')}.
            </span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}