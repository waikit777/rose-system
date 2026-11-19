import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import PageShell from '@/components/PageShell';
import SummaryCard from '@/components/dashboard/SummaryCard';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import EstimateActualChart from '@/components/research/EstimateActualChart';
import UtilizationChart from '@/components/research/UtilizationChart';
import CompletenessChart from '@/components/research/CompletenessChart';
import TrendChart from '@/components/research/TrendChart';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { Button } from '@/components/ui/button';
import { isPermissionError } from '@/lib/loadErrors';
import { CalendarDays, Gauge, Users, TrendingUp, ShieldCheck, ClipboardCheck, FilterX, Inbox } from 'lucide-react';

// Small-group suppression: counts of 1-4 are shown as "< 5" to protect privacy.
const mask = (n) => (n === null || n === undefined ? 'Unknown' : n === 0 ? 0 : n < 5 ? '< 5' : n);
const chartVal = (n) => (n === null || n === undefined ? null : n > 0 && n < 5 ? null : n);
const fmt1 = (n) => (Number.isInteger(n) ? n : Number(n).toFixed(1));
// Suppress an average when it is built from fewer than 5 events.
const protect = (n, count) => (count < 5 ? '< 5' : n);

export default function AggregateResults() {
  const [items, setItems] = useState([]);
  const [baseRate, setBaseRate] = useState(85);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ event: 'all', location: 'all', from: '', to: '' });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke('researchSummary', { base_rate: 85 });
      setItems(res.data?.items || []);
      setBaseRate(res.data?.base_rate || 85);
    } catch (e) {
      setError(e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const locations = useMemo(() => {
    const set = new Set();
    items.forEach((e) => { if (e.location) set.add(e.location); });
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => items.filter((e) => {
    if (filters.event !== 'all' && e.event_id !== filters.event) return false;
    if (filters.location !== 'all' && e.location !== filters.location) return false;
    if (filters.from && (e.event_date || '') < filters.from) return false;
    if (filters.to && (e.event_date || '') > filters.to) return false;
    return true;
  }), [items, filters]);

  const withEst = filtered.filter((r) => r.estimated_attendance != null);
  const withActual = filtered.filter((r) => r.actual_attendance != null);
  const withUtil = filtered.filter((r) => r.capacity_utilisation != null);
  const withComp = filtered.filter((r) => r.reporting_completeness != null);
  const avg = (arr, f) => (arr.length ? arr.reduce((s, r) => s + r[f], 0) / arr.length : null);
  const avgEst = avg(withEst, 'estimated_attendance');
  const avgActual = avg(withActual, 'actual_attendance');
  const avgUtil = avg(withUtil, 'capacity_utilisation');
  const avgComp = avg(withComp, 'reporting_completeness');
  const recorded = withActual.length;
  const missing = filtered.length - recorded;

  const estimateActualData = filtered.map((r) => ({ name: r.title, Estimated: chartVal(r.estimated_attendance), Actual: chartVal(r.actual_attendance) }));
  const utilizationData = filtered.filter((r) => r.capacity_utilisation != null).map((r) => ({ name: r.title, Utilization: r.capacity_utilisation }));
  const completenessData = [{ name: 'Recorded', value: recorded }, { name: 'Missing', value: missing }];
  const trendData = filtered.filter((r) => r.actual_attendance != null).map((r) => ({ date: r.event_date || '—', Actual: chartVal(r.actual_attendance) }));

  const hasFilters = filters.event !== 'all' || filters.location !== 'all' || !!filters.from || !!filters.to;
  const clearFilters = () => setFilters({ event: 'all', location: 'all', from: '', to: '' });

  if (error) {
    return (
      <PageShell title="Research Summary" description="Privacy-protected aggregate reporting for research review.">
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the research summary."}
          description={isPermissionError(error) ? 'Ask a coordinator if you need access to the research summary.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      </PageShell>
    );
  }

  return (
    <PageShell title="Research Summary" description="Privacy-protected aggregate reporting for research review.">
      <div className="flex items-start gap-2 rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Aggregate event-level data only. Individual community interest and participant-level records are excluded. Estimated attendance uses a {baseRate}% attendance rate applied to active interest. Per-event counts from fewer than 5 people are suppressed to protect small groups; averages built from fewer than 5 events are shown as &lt; 5. Reporting completeness is a workflow metric and is not suppressed.</span>
      </div>

      {loading ? (
        <SkeletonGrid count={5} height="h-24" className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5" label="Loading research figures" />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <SummaryCard icon={CalendarDays} iconClass="bg-rose-100 text-rose-600" label="Total Events" value={filtered.length} />
          <SummaryCard icon={TrendingUp} iconClass="bg-blue-100 text-blue-600" label="Avg Estimated" value={avgEst != null ? protect(fmt1(avgEst), withEst.length) : 'Unknown'} />
          <SummaryCard icon={Users} iconClass="bg-emerald-100 text-emerald-600" label="Avg Actual" value={avgActual != null ? protect(fmt1(avgActual), withActual.length) : 'Unknown'} />
          <SummaryCard icon={Gauge} iconClass="bg-amber-100 text-amber-600" label="Avg Capacity Use" value={avgUtil != null ? `${protect(fmt1(avgUtil), withUtil.length)}%` : 'Unknown'} />
          <SummaryCard icon={ClipboardCheck} iconClass="bg-violet-100 text-violet-600" label="Avg Reporting" value={avgComp != null ? `${fmt1(avgComp)}%` : 'N/A'} />
        </div>
      )}

      <Card className="mt-4 shadow-sm">
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="filter-event">Event</Label>
              <Select value={filters.event} onValueChange={(v) => setFilters((f) => ({ ...f, event: v }))}>
                <SelectTrigger id="filter-event"><SelectValue placeholder="All events" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All events</SelectItem>
                  {items.map((e) => <SelectItem key={e.event_id} value={e.event_id}>{e.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="filter-location">Location</Label>
              <Select value={filters.location} onValueChange={(v) => setFilters((f) => ({ ...f, location: v }))}>
                <SelectTrigger id="filter-location"><SelectValue placeholder="All locations" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All locations</SelectItem>
                  {locations.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="filter-from">From date</Label>
              <Input id="filter-from" type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} />
            </div>
            <div>
              <Label htmlFor="filter-to">To date</Label>
              <Input id="filter-to" type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} />
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <SkeletonGrid count={4} height="h-72" className="mt-4 grid gap-4 lg:grid-cols-2" label="Loading research summary" />
      ) : filtered.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={Inbox}
          title={items.length === 0 ? 'Not enough data is available for this analysis yet.' : 'No events match the current filters.'}
          description={items.length === 0
            ? 'Attendance and estimate data appear here once events have been recorded.'
            : 'Try a different event, location or date range.'}
          action={items.length === 0
            ? undefined
            : <Button variant="outline" onClick={clearFilters}><FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters</Button>}
        />
      ) : (
        <>
          <Card className="mt-4 shadow-sm">
            <CardContent className="p-0">
              {/* Narrow screens: the same figures as compact rows, so nothing is
                  hidden and no horizontal scrolling is needed. */}
              <ul className="divide-y md:hidden">
                {filtered.map((r) => (
                  <li key={r.event_id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 break-words font-medium">{r.title}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">{r.event_date || 'Unknown'}</span>
                    </div>
                    <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                      <div><dt className="text-xs text-muted-foreground">Estimated</dt><dd>{mask(r.estimated_attendance)}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Actual</dt><dd>{mask(r.actual_attendance)}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Capacity use</dt><dd>{r.capacity_utilisation != null ? `${r.capacity_utilisation}%` : 'Unknown'}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Reporting</dt><dd>{r.reporting_completeness != null ? `${r.reporting_completeness}%` : 'No overdue tasks'}</dd></div>
                    </dl>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <caption className="px-5 py-3 text-left text-xs text-muted-foreground">Per-event aggregate: estimated and actual attendance, capacity utilisation and reporting completeness. Small counts are suppressed.</caption>
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th scope="col" className="px-5 py-3 font-medium">Event</th>
                      <th scope="col" className="px-3 py-3 font-medium">Date</th>
                      <th scope="col" className="px-3 py-3 font-medium">Estimated</th>
                      <th scope="col" className="px-3 py-3 font-medium">Actual</th>
                      <th scope="col" className="px-3 py-3 font-medium">Capacity use</th>
                      <th scope="col" className="px-3 py-3 font-medium">Reporting</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r) => (
                      <tr key={r.event_id} className="border-b last:border-0">
                        <th scope="row" className="px-5 py-3 text-left font-medium text-foreground">{r.title}</th>
                        <td className="px-3 py-3 text-muted-foreground">{r.event_date || 'Unknown'}</td>
                        <td className="px-3 py-3">{mask(r.estimated_attendance)}</td>
                        <td className="px-3 py-3">{mask(r.actual_attendance)}</td>
                        <td className="px-3 py-3">{r.capacity_utilisation != null ? `${r.capacity_utilisation}%` : 'Unknown'}</td>
                        <td className="px-3 py-3">{r.reporting_completeness != null ? `${r.reporting_completeness}%` : 'No overdue tasks'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card className="shadow-sm">
              <CardContent className="p-5">
                <h3 className="text-sm font-semibold">Estimated vs Actual Attendance</h3>
                <div className="mt-3"><EstimateActualChart data={estimateActualData} /></div>
              </CardContent>
            </Card>
            <Card className="shadow-sm">
              <CardContent className="p-5">
                <h3 className="text-sm font-semibold">Capacity Utilisation</h3>
                <div className="mt-3"><UtilizationChart data={utilizationData} /></div>
              </CardContent>
            </Card>
            <Card className="shadow-sm">
              <CardContent className="p-5">
                <h3 className="text-sm font-semibold">Attendance Recording</h3>
                <div className="mt-3"><CompletenessChart data={completenessData} /></div>
                <p className="mt-2 text-xs text-muted-foreground">{recorded} of {filtered.length} events have attendance recorded.</p>
              </CardContent>
            </Card>
            <Card className="shadow-sm">
              <CardContent className="p-5">
                <h3 className="text-sm font-semibold">Event Outcome Trend</h3>
                <div className="mt-3"><TrendChart data={trendData} /></div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </PageShell>
  );
}