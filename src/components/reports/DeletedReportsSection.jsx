import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import ReportField from '@/components/reports/ReportField';
import { ChevronDown, RotateCcw, Trash2, CalendarDays, Radio, User, Clock, FileText } from 'lucide-react';

// Admin-only view of soft-deleted Outreach Reports. These rows are read-only
// history: an Admin can restore one, nothing here permanently erases it.
export default function DeletedReportsSection({ items, taskTitle, eventTitle, leaderName, deletedByName, onRestore }) {
  const [open, setOpen] = useState(false);
  const fmtDate = (d) => (d ? String(d).slice(0, 10) : 'Unknown');
  const fmtStamp = (d) => {
    const s = d ? String(d) : '';
    return s ? `${s.slice(0, 10)} ${s.slice(11, 16)}` : 'Unknown';
  };

  return (
    <Card className="shadow-sm">
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <button type="button" className="flex w-full items-center justify-between gap-3 p-5 text-left" aria-label="Toggle deleted reports">
            <span className="flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-rose-600" />
              <span className="font-medium">Deleted Reports</span>
              <span className="text-sm text-muted-foreground">({items.length})</span>
            </span>
            <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="space-y-3 px-5 pb-5">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No deleted reports.</p>
            ) : (
              items.map((r) => (
                <div key={r.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium leading-snug break-words">{taskTitle(r.outreach_task_id)}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <FileText className="h-3.5 w-3.5" />{eventTitle(r.event_id)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRestore(r)}
                      aria-label={`Restore ${taskTitle(r.outreach_task_id)}`}
                    >
                      <RotateCcw className="mr-1 h-4 w-4" />Restore
                    </Button>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
                    <ReportField icon={User} label="Community leader" value={leaderName(r.community_leader_id)} />
                    <ReportField icon={Radio} label="Outreach channel" value={r.outreach_channel || 'Unknown'} />
                    <ReportField icon={CalendarDays} label="Activity date" value={fmtDate(r.report_date)} />
                    <ReportField icon={Clock} label="Deleted at" value={fmtStamp(r.deleted_at)} />
                    <ReportField icon={User} label="Deleted by" value={deletedByName(r)} />
                  </div>
                </div>
              ))
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}