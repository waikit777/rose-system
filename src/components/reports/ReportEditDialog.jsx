import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const CHANNELS = ['Door-to-Door', 'Phone', 'Paper Form', 'Community Meeting', 'SMS/WhatsApp', 'Social Media', 'Email', 'Other'];
const blank = { report_date: '', outreach_channel: '', households_contacted: '', people_interested: '', notes: '' };

// A Community Leader editing their own report. The task, event link, creator and
// reporting method are shown read-only: only the report content is editable.
export default function ReportEditDialog({ report, open, onOpenChange, taskTitle, onSubmit }) {
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open && report) {
      setForm({
        report_date: report.report_date ? String(report.report_date).slice(0, 10) : '',
        outreach_channel: report.outreach_channel || '',
        households_contacted: report.households_contacted == null ? '' : String(report.households_contacted),
        people_interested: report.people_interested == null ? '' : String(report.people_interested),
        notes: report.notes || '',
      });
      setErrors({});
    }
  }, [open, report]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const num = (v) => (v === '' ? null : Number(v));

  const submit = () => {
    const e = {};
    if (!form.report_date) e.report_date = 'Select the activity date';
    if (!form.outreach_channel) e.outreach_channel = 'Select an outreach channel';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSubmit({
      report_date: form.report_date,
      outreach_channel: form.outreach_channel,
      households_contacted: num(form.households_contacted),
      people_interested: num(form.people_interested),
      notes: form.notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>Edit Outreach Report</DialogTitle></DialogHeader>
        <div className="space-y-5">
          <section className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Report</h4>
            <p className="text-sm text-muted-foreground">Task: <span className="font-medium text-foreground">{report ? taskTitle(report.outreach_task_id) : ''}</span></p>
            <p className="text-xs text-muted-foreground">The task, event link, original creator and reporting method stay unchanged.</p>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Activity</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Activity date</Label>
                <Input type="date" value={form.report_date} onChange={(e) => set('report_date', e.target.value)} />
                {errors.report_date && <p className="mt-1 text-xs text-rose-600">{errors.report_date}</p>}
              </div>
              <div>
                <Label>Outreach channel</Label>
                <Select value={form.outreach_channel} onValueChange={(v) => set('outreach_channel', v)}>
                  <SelectTrigger><SelectValue placeholder="Select channel" /></SelectTrigger>
                  <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
                {errors.outreach_channel && <p className="mt-1 text-xs text-rose-600">{errors.outreach_channel}</p>}
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Responses (optional)</h4>
            <p className="text-xs text-muted-foreground">Leave blank if unknown. Unknown values are preserved, not converted to zero.</p>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Estimated reach</Label><Input type="number" min="0" value={form.households_contacted} onChange={(e) => set('households_contacted', e.target.value)} /></div>
              <div><Label>Reported responses</Label><Input type="number" min="0" value={form.people_interested} onChange={(e) => set('people_interested', e.target.value)} /></div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</h4>
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </section>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-rose-600 hover:bg-rose-700">Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}