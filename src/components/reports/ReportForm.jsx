import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { userDisplayName } from '@/lib/userName';

const CHANNELS = ['Door-to-Door', 'Phone', 'Paper Form', 'Community Meeting', 'SMS/WhatsApp', 'Social Media', 'Email', 'Other'];
const METHODS_ASSISTED = ['Phone', 'Paper', 'Assisted Entry'];
const today = () => new Date().toISOString().slice(0, 10);
const empty = {
  outreach_task_id: '', report_date: '', entry_date: today(),
  outreach_channel: '', reporting_method: '', households_contacted: '',
  people_interested: '', notes: '',
};

export default function ReportForm({ open, onOpenChange, mode, tasks, assignees, presetTaskId, onSubmit }) {
  const assisted = mode === 'assisted';
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      const task = presetTaskId ? tasks.find((t) => t.id === presetTaskId) : null;
      setForm({
        ...empty,
        entry_date: today(),
        outreach_task_id: presetTaskId || '',
        outreach_channel: task?.outreach_channel || '',
        reporting_method: assisted ? 'Phone' : 'Online',
      });
      setErrors({});
    }
  }, [open, assisted, presetTaskId, tasks]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const selectedTask = tasks.find((t) => t.id === form.outreach_task_id);
  const leaderName = selectedTask ? (() => { const a = assignees.find((x) => x.id === selectedTask.community_leader_id); return a ? userDisplayName(a) : 'Unknown'; })() : null;

  const validate = () => {
    const e = {};
    if (!form.outreach_task_id) e.outreach_task_id = 'Select a task';
    if (!form.report_date) e.report_date = 'Select the activity date';
    if (!form.outreach_channel) e.outreach_channel = 'Select an outreach channel';
    if (!form.reporting_method) e.reporting_method = 'Select a reporting method';
    if (assisted && !form.entry_date) e.entry_date = 'Select the entry date';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const payload = {
      outreach_task_id: form.outreach_task_id,
      event_id: selectedTask?.event_id || null,
      report_date: form.report_date,
      outreach_channel: form.outreach_channel,
      reporting_method: form.reporting_method,
      households_contacted: form.households_contacted === '' ? null : Number(form.households_contacted),
      people_interested: form.people_interested === '' ? null : Number(form.people_interested),
      entry_date: form.entry_date || today(),
      notes: form.notes || null,
    };
    if (assisted) payload.community_leader_id = selectedTask?.community_leader_id || null;
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{assisted ? 'Add Assisted Report' : 'Submit Outreach Report'}</DialogTitle></DialogHeader>
        <div className="space-y-5">
          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Task</h4>
            <div>
              <Label>Outreach task</Label>
              <Select value={form.outreach_task_id} onValueChange={(v) => set('outreach_task_id', v)}>
                <SelectTrigger><SelectValue placeholder="Select task" /></SelectTrigger>
                <SelectContent>
                  {tasks.length === 0
                    ? <SelectItem value="_none" disabled>No tasks available</SelectItem>
                    : tasks.map((t) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.outreach_task_id && <p className="mt-1 text-xs text-rose-600">{errors.outreach_task_id}</p>}
            </div>
            {assisted && selectedTask && (
              <p className="text-xs text-muted-foreground">Original community leader: <span className="font-medium text-foreground">{leaderName}</span> (retained)</p>
            )}
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Activity</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Activity date</Label>
                <Input type="date" value={form.report_date} onChange={(e) => set('report_date', e.target.value)} />
                {errors.report_date && <p className="mt-1 text-xs text-rose-600">{errors.report_date}</p>}
              </div>
              {assisted && (
                <div>
                  <Label>Entry date</Label>
                  <Input type="date" value={form.entry_date} onChange={(e) => set('entry_date', e.target.value)} />
                  {errors.entry_date && <p className="mt-1 text-xs text-rose-600">{errors.entry_date}</p>}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Outreach channel</Label>
                <Select value={form.outreach_channel} onValueChange={(v) => set('outreach_channel', v)}>
                  <SelectTrigger><SelectValue placeholder="Select channel" /></SelectTrigger>
                  <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
                {errors.outreach_channel && <p className="mt-1 text-xs text-rose-600">{errors.outreach_channel}</p>}
              </div>
              <div>
                <Label>Reporting method</Label>
                <Select value={form.reporting_method} onValueChange={(v) => set('reporting_method', v)}>
                  <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                  <SelectContent>{(assisted ? METHODS_ASSISTED : ['Online']).map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
                {errors.reporting_method && <p className="mt-1 text-xs text-rose-600">{errors.reporting_method}</p>}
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
          <Button onClick={submit} className="bg-rose-600 hover:bg-rose-700">{assisted ? 'Save assisted report' : 'Submit report'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}