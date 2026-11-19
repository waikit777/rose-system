import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import PageShell from '@/components/PageShell';
import SummaryCard from '@/components/dashboard/SummaryCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import StatusBadge from '@/components/StatusBadge';
import WarningChip from '@/components/estimates/WarningChip';
import ComparisonBars from '@/components/estimates/ComparisonBars';
import AiEstimateSection from '@/components/estimates/AiEstimateSection';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { isPermissionError } from '@/lib/loadErrors';
import { ThumbsUp, Users, Gauge, AlertTriangle, Info, CalendarDays, Inbox, Sliders } from 'lucide-react';

const STALE_DAYS = 14;
const DEFAULT_RATES = { low: 70, base: 85, high: 100 };

const sumKnown = (recs, field) => {
  const known = recs.map((r) => r[field]).filter((v) => v !== null && v !== undefined && v !== '');
  if (known.length === 0) return null;
  return known.reduce((s, v) => s + Number(v), 0);
};

function computeEstimate(event, interests, tasks, reports, rates) {
  const evInterests = interests.filter((i) => i.event_id === event.id);
  const activeRecs = evInterests.filter((i) => i.status === 'Active' || i.status === 'Corrected');
  const activeInterest = sumKnown(activeRecs, 'confirmed_interest');
  const capacity = event.capacity ?? null;
  const low = activeInterest != null ? Math.round((activeInterest * rates.low) / 100) : null;
  const base = activeInterest != null ? Math.round((activeInterest * rates.base) / 100) : null;
  const high = activeInterest != null ? Math.round((activeInterest * rates.high) / 100) : null;
  const calcDate = new Date().toISOString().slice(0, 10);
  const evTasks = tasks.filter((t) => t.event_id === event.id);
  const reportedTaskIds = new Set(reports.map((r) => r.outreach_task_id).filter(Boolean));
  const missingReports = evTasks.filter((t) => t.due_date && t.due_date < calcDate && !reportedTaskIds.has(t.id)).length;
  const interestDates = evInterests.map((i) => i.recorded_date || i.updated_at || i.created_at).filter(Boolean).sort().reverse();
  const latestInterest = interestDates[0] || null;
  const stale = latestInterest ? (Date.now() - new Date(latestInterest).getTime()) / 86400000 > STALE_DAYS : false;
  const warnings = [];
  if (capacity != null && high != null && high > capacity) warnings.push('high_exceeds_capacity');
  if (missingReports > 0) warnings.push('missing_reports');
  if (stale) warnings.push('stale_data');
  if (activeInterest == null) warnings.push('insufficient_data');
  const limitations = [];
  if (activeInterest == null) limitations.push('Active interest is unknown');
  if (capacity == null) limitations.push('No service capacity set');
  if (missingReports > 0) limitations.push(`${missingReports} missing report(s) for this event`);
  if (stale) limitations.push('Interest data is more than 14 days old');
  return { activeInterest, capacity, low, base, high, calcDate, missingReports, warnings, limitations, sufficient: activeInterest != null };
}

function Field({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

export default function Estimates() {
  const [events, setEvents] = useState([]);
  const [interests, setInterests] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rates, setRates] = useState(() => {
    try { const s = localStorage.getItem('rose.attendance.rates'); if (s) return { ...DEFAULT_RATES, ...JSON.parse(s) }; } catch { /* ignore */ }
    return DEFAULT_RATES;
  });

  useEffect(() => {
    try { localStorage.setItem('rose.attendance.rates', JSON.stringify(rates)); } catch { /* ignore */ }
  }, [rates]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ev, ir, tk, rp] = await Promise.all([
        base44.functions.invoke('supabaseData', { entity: 'event', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'interest_record', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'outreach_task', action: 'list' }),
        base44.functions.invoke('supabaseData', { entity: 'outreach_report', action: 'list' }),
      ]);
      setEvents(ev.data?.items || []);
      setInterests(ir.data?.items || []);
      setTasks(tk.data?.items || []);
      setReports(rp.data?.items || []);
    } catch (e) {
      setError(e);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const calcByEvent = useMemo(
    () => events.map((e) => ({ event: e, calc: computeEstimate(e, interests, tasks, reports, rates) })),
    [events, interests, tasks, reports, rates]
  );

  const na = (v) => (v === null || v === undefined ? 'Unknown' : v);
  const activeEvents = events.filter((e) => e.status !== 'cancelled' && e.status !== 'completed');
  const totalCapacity = sumKnown(activeEvents, 'capacity');
  const activeInterestTotal = sumKnown(interests.filter((i) => i.status === 'Active' || i.status === 'Corrected'), 'confirmed_interest');
  const baseTotal = sumKnown(calcByEvent.map((c) => c.calc), 'base');
  const capacityRisk = calcByEvent.filter(({ calc }) => calc.warnings.includes('high_exceeds_capacity')).length;

  const setRate = (k, v) => {
    const n = Number(v);
    setRates((r) => ({ ...r, [k]: isNaN(n) ? 0 : Math.max(0, Math.min(100, n)) }));
  };

  if (error) {
    return (
      <PageShell title="Attendance Estimates" description="Transparent low, base and high attendance scenarios from configurable rates.">
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the attendance estimates."}
          description={isPermissionError(error) ? 'Estimates are limited to coordinators and administrators.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Attendance Estimates"
      description="Transparent low, base and high attendance scenarios from configurable rates, plus an optional AI historical comparison for Coordinators and Admins."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard icon={ThumbsUp} iconClass="bg-emerald-100 text-emerald-600" label="Active Interest" value={na(activeInterestTotal)} />
        <SummaryCard icon={Users} iconClass="bg-rose-100 text-rose-600" label="Service Capacity" value={na(totalCapacity)} />
        <SummaryCard icon={Gauge} iconClass="bg-blue-100 text-blue-600" label="Base Estimate" value={na(baseTotal)} />
        <SummaryCard icon={AlertTriangle} iconClass="bg-amber-100 text-amber-600" label="Capacity Risk" value={capacityRisk} />
      </div>

      <Card className="mt-4 shadow-sm">
        <CardContent className="p-5">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-rose-600" />
            <h3 className="font-medium">Assumptions</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Attendance rates applied to active interest. Adjust to recalculate every scenario. Saved on this device.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div><Label htmlFor="rate-low">Low rate (%)</Label><Input id="rate-low" type="number" min="0" max="100" value={rates.low} onChange={(e) => setRate('low', e.target.value)} /></div>
            <div><Label htmlFor="rate-base">Base rate (%)</Label><Input id="rate-base" type="number" min="0" max="100" value={rates.base} onChange={(e) => setRate('base', e.target.value)} /></div>
            <div><Label htmlFor="rate-high">High rate (%)</Label><Input id="rate-high" type="number" min="0" max="100" value={rates.high} onChange={(e) => setRate('high', e.target.value)} /></div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Example: active interest 60 with low 70% / base 85% / high 100% gives 42 / 51 / 60.</p>
        </CardContent>
      </Card>

      <p className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs text-muted-foreground">
        <Info className="h-4 w-4 shrink-0" />Estimates are transparent planning guides from active interest × attendance rates. They are not guaranteed predictions.
      </p>

      {/* AI Historical Estimate — historical similar-event analysis, restricted to
          Coordinators and Admins and kept separate from the Calculated Estimate. */}
      {!loading && <AiEstimateSection events={events} calcByEvent={calcByEvent} />}

      {loading ? (
        <SkeletonGrid count={4} height="h-72" className="mt-4 grid gap-4 lg:grid-cols-2" label="Loading attendance estimates" />
      ) : events.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={Inbox}
          title="No events to estimate yet."
          description="Create an event and record community interest to see attendance scenarios."
          action={<Button asChild className="bg-rose-600 hover:bg-rose-700"><Link to="/events">Create Event</Link></Button>}
        />
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {calcByEvent.map(({ event: e, calc }) => (
            <Card key={e.id} className="flex flex-col shadow-sm">
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-medium">{e.title}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Calculated: {calc.calcDate}</p>
                  </div>
                  <StatusBadge status={e.status} />
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Recorded Facts</p>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <Field icon={ThumbsUp} label="Active interest" value={calc.activeInterest == null ? 'Unknown' : calc.activeInterest} />
                    <Field icon={Users} label="Service capacity" value={calc.capacity == null ? 'Unknown' : calc.capacity} />
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Calculated Estimates</p>
                  {calc.sufficient ? (
                    <div className="mt-3"><ComparisonBars low={calc.low} base={calc.base} high={calc.high} capacity={calc.capacity} /></div>
                  ) : (
                    <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm text-muted-foreground"><Info className="h-4 w-4" />Insufficient data — active interest is unknown for this event.</div>
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Assumptions Used</p>
                  <p className="mt-2 text-sm text-muted-foreground">Low {rates.low}% · Base {rates.base}% · High {rates.high}% applied to active interest.</p>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Data Limitations</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {calc.warnings.length
                      ? calc.warnings.map((w) => <WarningChip key={w} type={w} />)
                      : <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700"><Info className="h-4 w-4" />No limitations flagged.</span>}
                  </div>
                  {calc.limitations.length > 0 && (
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
                      {calc.limitations.map((l, i) => <li key={i}>{l}</li>)}
                    </ul>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}