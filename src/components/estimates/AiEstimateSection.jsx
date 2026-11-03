import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle, Inbox } from 'lucide-react';
import AiEstimateTargetForm from './AiEstimateTargetForm';
import AiEstimateCard from './AiEstimateCard';
import AiEstimateReasoning from './AiEstimateReasoning';
import {
  UNAVAILABLE_MESSAGE,
  aiSnapshotsFor,
  canUseAiEstimates,
  latestAiSnapshot,
  missingEventFields,
} from '@/lib/aiEstimates';

// AI Historical Estimate: historical similar-event analysis, kept separate from
// the rule-based Calculated Estimate above. Restricted to Coordinators and
// Admins — the server re-checks the role on every call.
export default function AiEstimateSection({ events, calcByEvent }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const allowed = canUseAiEstimates(user?.role);

  const [snapshots, setSnapshots] = useState([]);
  const [targetId, setTargetId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const upcoming = useMemo(
    () => events
      .filter((e) => e.status !== 'completed' && e.status !== 'cancelled')
      .sort((a, b) => String(a.event_date || '9999').localeCompare(String(b.event_date || '9999'))),
    [events]
  );

  useEffect(() => {
    if (!allowed) return;
    base44.functions
      .invoke('aiAttendanceEstimate', { action: 'list' })
      .then((res) => setSnapshots(res.data?.items || []))
      .catch(() => setSnapshots([]));
  }, [allowed]);

  useEffect(() => {
    if (!targetId && upcoming.length) setTargetId(upcoming[0].id);
  }, [upcoming, targetId]);

  if (!allowed) return null;

  const target = upcoming.find((e) => e.id === targetId) || null;
  const calc = calcByEvent.find((c) => c.event.id === targetId)?.calc || null;
  const history = aiSnapshotsFor(snapshots, targetId);
  const latest = history[0] || null;
  const missing = missingEventFields(target);

  const generate = async () => {
    if (!target) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await base44.functions.invoke('aiAttendanceEstimate', { action: 'generate', event_id: target.id });
      const data = res.data || {};
      if (data.status === 'ok' && data.item) {
        setSnapshots((prev) => [data.item, ...prev]);
        toast({ title: 'AI estimate generated', description: 'The previous estimate is kept as history.' });
      } else if (data.status === 'insufficient_event_info') {
        setNotice({ tone: 'warn', message: `${data.message} Missing: ${(data.missing || []).join(', ')}.` });
      } else if (data.status === 'insufficient_history') {
        setNotice({ tone: 'warn', message: data.message || 'Insufficient historical data for AI estimate.' });
      } else {
        setNotice({ tone: 'error', message: UNAVAILABLE_MESSAGE });
      }
    } catch {
      setNotice({ tone: 'error', message: UNAVAILABLE_MESSAGE });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 space-y-4">
      <div>
        <h2 className="text-base font-semibold">AI Historical Estimate</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Historical similar-event analysis for Coordinators and Admins, kept separate from the Calculated Estimate above. The AI
          compares the selected event with past events that already have recorded attendance.
        </p>
      </div>

      <AiEstimateTargetForm
        events={upcoming}
        targetId={targetId}
        onTargetChange={setTargetId}
        missing={missing}
        hasEstimate={!!latest}
        busy={busy}
        onGenerate={generate}
      />

      {notice && (
        <p
          className={`flex items-start gap-2 rounded-lg p-3 text-sm ${
            notice.tone === 'error' ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-800'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice.message}</span>
        </p>
      )}

      {!target ? (
        <p className="text-sm text-muted-foreground">No upcoming event is available to estimate.</p>
      ) : !latest ? (
        <Card className="shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Inbox className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-medium">No AI estimate yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Generate an AI estimate to compare this event with similar past events.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <AiEstimateCard target={target} calc={calc} snapshot={latest} generatedBy={latest.generated_by_name} />
          <AiEstimateReasoning snapshot={latest} history={history} />
        </div>
      )}
    </section>
  );
}