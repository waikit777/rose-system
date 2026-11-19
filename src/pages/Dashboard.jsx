import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import SummaryCard from '@/components/dashboard/SummaryCard';
import QuickAction from '@/components/dashboard/QuickAction';
import Panel from '@/components/dashboard/Panel';
import ManagementOverview from '@/components/dashboard/ManagementOverview';
import NeedsAttention from '@/components/dashboard/NeedsAttention';
import RecentActivity from '@/components/dashboard/RecentActivity';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import { isPermissionError } from '@/lib/loadErrors';
import { relativeTime } from '@/lib/relativeTime';
import {
  Users, TrendingUp, AlertCircle, Flame, Clock, History, Gauge, BarChart3,
  CalendarPlus, UserPlus, ThumbsUp, ClipboardCheck,
  CalendarDays, FileText, Flag, ClipboardList,
} from 'lucide-react';
import { roleLabel } from '@/lib/roles';
import { decisionLabel } from '@/lib/decisions';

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
  // Shortcuts only — each one leads to a page this role is already authorised
  // to open, and the menu remains the full list.
  const actions = {
    community_leader: [
      { to: '/tasks', icon: ClipboardList, label: 'View Assigned Tasks', color: 'bg-rose-500' },
      { to: '/reports', icon: FileText, label: 'Submit Outreach Report', color: 'bg-blue-500' },
    ],
    researcher: [
      { to: '/aggregate', icon: BarChart3, label: 'View Research Summary', color: 'bg-rose-500' },
    ],
  }[role] || [];

  const guidance = {
    community_leader: 'Your assigned tasks and reports are grouped under Outreach & Demand in the menu.',
    researcher: 'The privacy-protected research summary is grouped under Analysis in the menu.',
  }[role] || 'Use the menu to navigate the system.';

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dashboard</p>
        <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight">Welcome, {firstName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as a {roleLabel(role)}. {guidance}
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

export default function Dashboard() {
  const { user } = useAuth();
  const role = (user?.role === 'admin' ? 'coordinator' : user?.role) || 'researcher';
  const isCoord = role === 'coordinator';
  const firstName = (user?.display_name || user?.full_name || '').split(' ')[0] || 'there';

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(isCoord);
  const [error, setError] = useState(null);

  // One authorised request. The backend resolves the role from the session and
  // returns only the summary that role may see.
  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke('supabaseData', { action: 'dashboard' });
      setSummary(res.data || null);
    } catch (e) {
      setError(e);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isCoord) load(); }, [isCoord]);

  if (!isCoord) return <RoleDashboard role={role} firstName={firstName} />;

  const header = (
    <header>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dashboard</p>
      <h1 className="mt-1 break-words text-xl font-semibold tracking-tight sm:text-2xl">Welcome back, {firstName}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Here's your outreach &amp; demand overview for today.</p>
    </header>
  );

  if (loading) {
    return (
      <div className="space-y-8">
        {header}
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        {header}
        <ErrorState
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load your dashboard."}
          description={isPermissionError(error) ? 'Contact an administrator if you believe you should have access.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="space-y-8">
        {header}
        <EmptyState
          title="No dashboard data available yet."
          description="Figures appear once events, outreach tasks and reports have been recorded."
        />
      </div>
    );
  }

  // Every figure and record below is what the authorised backend response
  // contains for this role.
  const metrics = summary.metrics || {};
  const management = summary.management || null;
  const upcoming = summary.upcomingEvents || [];
  const recentDecisions = summary.recentDecisions || [];
  // A figure is printed only when the backend could confirm it; anything it
  // could not determine reads Unknown rather than 0.
  const na = (v, suffix = '') => (v === null || v === undefined ? 'Unknown' : `${v}${suffix}`);
  const capacitySub = [
    metrics.activeEventCount != null ? `Across ${metrics.activeEventCount} active events` : null,
    metrics.capacityMissingEvents > 0 ? `${metrics.capacityMissingEvents} with no capacity recorded` : null,
  ].filter(Boolean).join(' · ') || 'Recorded capacity for active events';
  const interestSub = metrics.demandVsCapacity != null
    ? `${metrics.demandVsCapacity}% of capacity`
    : (metrics.interestMissingRecords > 0 ? 'Some records have no confirmed figure' : 'Confirmed interest only');
  const completeness = metrics.dataCompleteness != null
    ? `${metrics.dataCompleteness}%`
    : (metrics.pastDueTaskCount === 0 ? 'N/A' : 'Unknown');
  const completenessSub = metrics.pastDueTaskCount == null
    ? 'Cannot be calculated from the records available'
    : (metrics.pastDueTaskCount ? 'Past-due tasks with reports' : 'No overdue tasks');

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dashboard</p>
        <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight">Welcome back, {firstName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Here's your outreach &amp; demand overview for today.</p>
      </header>

      {summary.partial && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Some figures show as Unknown because there are more records than this summary reads at once, so those totals cannot be confirmed.
        </p>
      )}

      {management && (
        <>
          <ManagementOverview overview={management.overview} role={summary.role} />
          <div className="grid gap-4 lg:grid-cols-2">
            <NeedsAttention items={management.needsAttention || []} />
            <RecentActivity items={management.activity || []} />
          </div>
        </>
      )}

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
          <SummaryCard icon={Users} iconClass="bg-rose-100 text-rose-600" label="Service Capacity" value={na(metrics.serviceCapacity)} sub={capacitySub} />
          <SummaryCard icon={TrendingUp} iconClass="bg-emerald-100 text-emerald-600" label="Active Interest" value={na(metrics.activeInterest)} sub={interestSub} />
          <SummaryCard icon={AlertCircle} iconClass="bg-amber-100 text-amber-600" label="Missing Reports" value={na(metrics.missingReports)} sub="Past-due tasks, no report" />
          <SummaryCard icon={Clock} iconClass="bg-orange-100 text-orange-600" label="Stale Reports" value={na(metrics.staleReports)} sub="Unreviewed over 7 days" />
          <SummaryCard icon={History} iconClass="bg-blue-100 text-blue-600" label="Last Update" value={relativeTime(metrics.lastUpdate)} sub="Most recent activity" />
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h2 className="text-base font-semibold">Calculated Estimates</h2>
          <p className="text-xs text-muted-foreground">Derived from the recorded facts above, not stored directly.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard icon={Gauge} iconClass="bg-blue-100 text-blue-600" label="Data Completeness" value={completeness} sub={completenessSub} />
          <SummaryCard icon={BarChart3} iconClass="bg-emerald-100 text-emerald-600" label="Demand vs Capacity" value={na(metrics.demandVsCapacity, '%')} sub={metrics.demandVsCapacity == null ? 'Unknown while capacity or interest is incomplete' : 'Active interest / capacity'} />
          <SummaryCard icon={Flame} iconClass="bg-orange-100 text-orange-600" label="Capacity Risk" value={na(metrics.capacityRiskEvents)} sub="Events near or over capacity" />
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
                  <p className="truncate text-xs text-muted-foreground">{d.event_title || '—'} · {d.decision_date || 'No date'}</p>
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