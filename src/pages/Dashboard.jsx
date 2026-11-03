import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import SummaryCard from '@/components/dashboard/SummaryCard';
import QuickAction from '@/components/dashboard/QuickAction';
import Panel from '@/components/dashboard/Panel';
import {
  Users, TrendingUp, AlertCircle, Flame, Clock, History, Gauge, BarChart3,
  CalendarPlus, UserPlus, ThumbsUp, ClipboardCheck,
  CalendarDays, FileText, Flag, ClipboardList, Settings,
} from 'lucide-react';

const ROLE_LABEL = { coordinator: 'Coordinator', community_leader: 'Community Leader', researcher: 'Researcher' };

const DECISION_LABELS = {
  expand_capacity: 'Increase Outreach',
  add_session: 'Increase Outreach',
  limit_attendance: 'Reduce Outreach',
  cancel: 'Pause Outreach',
  reschedule: 'Review Later',
};
const decisionLabel = (t) => DECISION_LABELS[t] || 'Continue Outreach';

const fetchList = (entity) =>
  base44.functions.invoke('supabaseData', { entity, action: 'list' }).then((r) => r.data?.items || []);

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-white shadow-sm animate-pulse" />)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-xl bg-white shadow-sm animate-pulse" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-40 rounded-xl bg-white shadow-sm animate-pulse" />)}
      </div>
    </div>
  );
}

function RoleDashboard({ role, firstName }) {
  const actions = {
    community_leader: [
      { to: '/tasks', icon: ClipboardList, label: 'My Tasks', color: 'bg-rose-500' },
      { to: '/reports', icon: FileText, label: 'Submit a Report', color: 'bg-blue-500' },
      { to: '/decisions', icon: Flag, label: 'Decisions', color: 'bg-emerald-500' },
      { to: '/aggregate', icon: BarChart3, label: 'Research Summary', color: 'bg-amber-500' },
    ],
    researcher: [
      { to: '/aggregate', icon: BarChart3, label: 'Research Summary', color: 'bg-rose-500' },
      { to: '/settings', icon: Settings, label: 'Settings', color: 'bg-blue-500' },
    ],
  }[role] || [];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome, {firstName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          You are signed in as a {ROLE_LABEL[role]}. Use the menu to navigate the system.
        </p>
      </header>
      <section>
        <h2 className="mb-3 text-base font-semibold">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {actions.map((a) => <QuickAction key={a.to} {...a} />)}
        </div>
      </section>
    </div>
  );
}

const sumKnown = (recs, field) => {
  const known = recs.map((r) => r[field]).filter((v) => v !== null && v !== undefined && v !== '');
  if (known.length === 0) return null;
  return known.reduce((s, v) => s + Number(v), 0);
};

const relativeTime = (ts) => {
  if (!ts) return 'Unknown';
  const diff = Date.now() - new Date(ts).getTime();
  if (diff < 0) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

export default function Dashboard() {
  const { user } = useAuth();
  const role = (user?.role === 'admin' ? 'coordinator' : user?.role) || 'researcher';
  const isCoord = role === 'coordinator';
  const firstName = (user?.display_name || user?.full_name || '').split(' ')[0] || 'there';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(isCoord);

  useEffect(() => {
    if (!isCoord) return;
    (async () => {
      setLoading(true);
      const [events, tasks, reports, interests, estimates, decisions] = await Promise.all([
        fetchList('event'),
        fetchList('outreach_task'),
        fetchList('outreach_report'),
        fetchList('interest_record'),
        fetchList('estimate_snapshot'),
        fetchList('outreach_decision'),
      ]);
      setData({ events, tasks, reports, interests, estimates, decisions });
      setLoading(false);
    })();
  }, [isCoord]);

  if (!isCoord) return <RoleDashboard role={role} firstName={firstName} />;

  if (loading || !data) {
    return (
      <div className="space-y-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {firstName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here's your outreach &amp; demand overview for today.</p>
        </header>
        <DashboardSkeleton />
      </div>
    );
  }

  const { events, tasks, reports, interests, estimates, decisions } = data;
  const eventTitle = (id) => events.find((e) => e.id === id)?.title || '—';
  const today = new Date().toISOString().slice(0, 10);
  const na = (v, suffix = '') => (v === null || v === undefined ? 'Unknown' : `${v}${suffix}`);

  const activeEvents = events.filter((e) => e.status !== 'cancelled' && e.status !== 'completed');
  const knownCapacities = activeEvents.map((e) => e.capacity).filter((c) => c !== null && c !== undefined);
  const totalCapacity = knownCapacities.length ? knownCapacities.reduce((s, c) => s + Number(c), 0) : null;

  const activeInterestRecs = interests.filter((i) => i.status === 'Active' || i.status === 'Corrected');
  const activeInterest = sumKnown(activeInterestRecs, 'confirmed_interest');

  const reportedTaskIds = new Set(reports.map((r) => r.outreach_task_id).filter(Boolean));
  const pastDueTasks = tasks.filter((t) => t.due_date && t.due_date < today);
  const missingReports = pastDueTasks.filter((t) => !reportedTaskIds.has(t.id)).length;

  const staleReports = reports.filter((r) => r.status !== 'reviewed' && r.created_at && (Date.now() - new Date(r.created_at).getTime()) > 7 * 86400000).length;

  // Same rule as the Research Summary Reporting metric: past-due outreach tasks
  // with at least one non-deleted linked report ÷ total past-due tasks × 100.
  // Deleted reports are already excluded by the report list query. null means
  // there are no past-due tasks to report on — shown as N/A, never as 0.
  const dataCompleteness = pastDueTasks.length
    ? Math.round((pastDueTasks.filter((t) => reportedTaskIds.has(t.id)).length / pastDueTasks.length) * 100)
    : null;

  const demandVsCapacity = (totalCapacity != null && activeInterest != null && totalCapacity > 0)
    ? Math.round((activeInterest / totalCapacity) * 100)
    : null;

  const capacityRiskEvents = events.filter((e) => {
    const ests = estimates.filter((x) => x.event_id === e.id);
    if (!ests.length || e.capacity == null) return false;
    return Math.max(...ests.map((x) => x.estimated_attendance || 0)) >= e.capacity;
  }).length;

  const allTimes = [];
  [...events, ...tasks, ...reports, ...interests, ...estimates, ...decisions].forEach((r) => {
    if (r.updated_at) allTimes.push(r.updated_at);
    if (r.created_at) allTimes.push(r.created_at);
  });
  const lastUpdate = allTimes.length ? allTimes.sort().reverse()[0] : null;

  const sortedEvents = [...events].sort((a, b) => (a.event_date || '9999').localeCompare(b.event_date || '9999'));
  const upcoming = sortedEvents.slice(0, 5);
  const recentDecisions = [...decisions].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 5);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {firstName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Here's your outreach &amp; demand overview for today.</p>
      </header>

      <section>
        <h2 className="mb-3 text-base font-semibold">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickAction to="/events" icon={CalendarPlus} label="Create Event" color="bg-rose-500" />
          <QuickAction to="/tasks" icon={UserPlus} label="Assign Outreach Task" color="bg-blue-500" />
          <QuickAction to="/interest" icon={ThumbsUp} label="Add Interest Record" color="bg-emerald-500" />
          <QuickAction to="/attendance" icon={ClipboardCheck} label="Record Attendance" color="bg-amber-500" />
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h2 className="text-base font-semibold">Recorded Facts</h2>
          <p className="text-xs text-muted-foreground">Data captured directly from events, outreach and reports. Missing values are shown as Unknown, not zero.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <SummaryCard icon={Users} iconClass="bg-rose-100 text-rose-600" label="Service Capacity" value={na(totalCapacity)} sub={`Across ${activeEvents.length} active events`} />
          <SummaryCard icon={TrendingUp} iconClass="bg-emerald-100 text-emerald-600" label="Active Interest" value={na(activeInterest)} sub={demandVsCapacity != null ? `${demandVsCapacity}% of capacity` : 'Confirmed interest only'} />
          <SummaryCard icon={AlertCircle} iconClass="bg-amber-100 text-amber-600" label="Missing Reports" value={missingReports} sub="Past-due tasks, no report" />
          <SummaryCard icon={Clock} iconClass="bg-orange-100 text-orange-600" label="Stale Reports" value={staleReports} sub="Unreviewed over 7 days" />
          <SummaryCard icon={History} iconClass="bg-blue-100 text-blue-600" label="Last Update" value={relativeTime(lastUpdate)} sub="Most recent activity" />
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h2 className="text-base font-semibold">Calculated Estimates</h2>
          <p className="text-xs text-muted-foreground">Derived from the recorded facts above, not stored directly.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard icon={Gauge} iconClass="bg-blue-100 text-blue-600" label="Data Completeness" value={dataCompleteness != null ? `${dataCompleteness}%` : 'N/A'} sub={pastDueTasks.length ? 'Past-due tasks with reports' : 'No overdue tasks'} />
          <SummaryCard icon={BarChart3} iconClass="bg-emerald-100 text-emerald-600" label="Demand vs Capacity" value={na(demandVsCapacity, '%')} sub="Active interest / capacity" />
          <SummaryCard icon={Flame} iconClass="bg-orange-100 text-orange-600" label="Capacity Risk" value={capacityRiskEvents} sub="Events near or over capacity" />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Coordinator Decisions" to="/decisions">
          <div className="space-y-3">
            {recentDecisions.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No decisions recorded.</p>
            ) : recentDecisions.map((d) => (
              <div key={d.id} className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <Flag className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{decisionLabel(d.decision_type)}</p>
                  <p className="truncate text-xs text-muted-foreground">{eventTitle(d.event_id)} · {d.decision_date || 'No date'}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Upcoming Events" to="/events">
          <div className="space-y-3">
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No upcoming events.</p>
            ) : upcoming.map((e) => (
              <div key={e.id} className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <CalendarDays className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{e.title}</p>
                  <p className="text-xs text-muted-foreground">{e.event_date || 'No date'} · {e.venue_name || e.location || 'No location'}</p>
                </div>
                {e.capacity != null && <span className="text-xs text-muted-foreground">Cap {e.capacity}</span>}
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}