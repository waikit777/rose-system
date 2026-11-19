import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Field from '@/components/forms/Field';
import DiscardChangesDialog from '@/components/forms/DiscardChangesDialog';
import { focusFirstError, friendlyError, numberError } from '@/lib/formErrors';
import { userDisplayName } from '@/lib/userName';
import { Loader2 } from 'lucide-react';

const CHANNELS = ['Door-to-Door', 'Phone', 'Paper Form', 'Community Meeting', 'SMS/WhatsApp', 'Social Media', 'Email', 'Other'];
const METHODS_ASSISTED = ['Phone', 'Paper', 'Assisted Entry'];
const today = () => new Date().toISOString().slice(0, 10);
const empty = {
  outreach_task_id: '', report_date: '', entry_date: today(),
  outreach_channel: '', reporting_method: '', households_contacted: '',
  people_interested: '', notes: '',
};
const ORDER = ['outreach_task_id', 'report_date', 'entry_date', 'outreach_channel', 'reporting_method', 'households_contacted', 'people_interested'];

export default function ReportForm({ open, onOpenChange, mode, tasks, assignees, presetTaskId, onSubmit }) {
  const assisted = mode === 'assisted';
  const [form, setForm] = useState(empty);
  const [snapshot, setSnapshot] = useState(JSON.stringify(empty));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (open) {
      const task = presetTaskId ? tasks.find((t) => t.id === presetTaskId) : null;
      const next = {
        ...empty,
        entry_date: today(),
        outreach_task_id: presetTaskId || '',
        outreach_channel: task?.outreach_channel || '',
        reporting_method: assisted ? 'Phone' : 'Online',
      };
      setForm(next);
      setSnapshot(JSON.stringify(next));
      setErrors({});
      setSubmitError('');
      setConfirmDiscard(false);
    }
  }, [open, assisted, presetTaskId, tasks]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => {
      if (!e[k]) return e;
      const next = { ...e };
      delete next[k];
      return next;
    });
  };

  const selectedTask = tasks.find((t) => t.id === form.outreach_task_id);
  const leaderName = selectedTask ? (() => { const a = assignees.find((x) => x.id === selectedTask.community_leader_id); return a ? userDisplayName(a) : 'Unknown'; })() : null;

  const dirty = JSON.stringify(form) !== snapshot;

  const requestClose = () => {
    if (saving) return;
    if (dirty) { setConfirmDiscard(true); return; }
    onOpenChange(false);
  };

  const validate = () => {
    const e = {};
    if (!form.outreach_task_id) e.outreach_task_id = 'Select an outreach task.';
    if (!form.report_date) e.report_date = 'Select the activity date.';
    if (!form.outreach_channel) e.outreach_channel = 'Select an outreach channel.';
    if (!form.reporting_method) e.reporting_method = 'Select a reporting method.';
    if (assisted && !form.entry_date) e.entry_date = 'Select the entry date.';
    const reach = numberError(form.households_contacted, 'Estimated reach');
    if (reach) e.households_contacted = reach;
    const responses = numberError(form.people_interested, 'Reported responses');
    if (responses) e.people_interested = responses;
    return e;
  };

  const submit = async () => {
    if (saving) return;
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      focusFirstError(e, ORDER);
      return;
    }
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
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit(payload);
    } catch (err) {
      setSubmitError(friendlyError(err, 'The report could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{assisted ? 'Add Assisted Report' : 'Submit Outreach Report'}</DialogTitle>
            <DialogDescription>
              Record the outreach activity for a task. Fields marked <span className="text-rose-600">*</span> are required.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Task</h4>
              <Field name="outreach_task_id" label="Outreach task" required error={errors.outreach_task_id}>
                <Select value={form.outreach_task_id} onValueChange={(v) => set('outreach_task_id', v)} disabled={saving}>
                  <SelectTrigger><SelectValue placeholder="Select task" /></SelectTrigger>
                  <SelectContent>
                    {tasks.length === 0
                      ? <SelectItem value="_none" disabled>No tasks available</SelectItem>
                      : tasks.map((t) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              {assisted && selectedTask && (
                <p className="text-xs text-muted-foreground">Original community leader: <span className="font-medium text-foreground">{leaderName}</span> (retained)</p>
              )}
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Activity</h4>
              <div className="grid grid-cols-2 gap-3">
                <Field name="report_date" htmlFor="report-date" label="Activity date" required error={errors.report_date}>
                  <Input id="report-date" type="date" value={form.report_date} onChange={(e) => set('report_date', e.target.value)} disabled={saving} />
                </Field>
                {assisted && (
                  <Field name="entry_date" htmlFor="entry-date" label="Entry date" required error={errors.entry_date}>
                    <Input id="entry-date" type="date" value={form.entry_date} onChange={(e) => set('entry_date', e.target.value)} disabled={saving} />
                  </Field>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field name="outreach_channel" label="Outreach channel" required error={errors.outreach_channel}>
                  <Select value={form.outreach_channel} onValueChange={(v) => set('outreach_channel', v)} disabled={saving}>
                    <SelectTrigger><SelectValue placeholder="Select channel" /></SelectTrigger>
                    <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field name="reporting_method" label="Reporting method" required error={errors.reporting_method}>
                  <Select value={form.reporting_method} onValueChange={(v) => set('reporting_method', v)} disabled={saving}>
                    <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                    <SelectContent>{(assisted ? METHODS_ASSISTED : ['Online']).map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Responses</h4>
              <p className="text-xs text-muted-foreground">Leave blank if unknown. Unknown values are preserved, not converted to zero.</p>
              <div className="grid grid-cols-2 gap-3">
                <Field name="households_contacted" htmlFor="report-reach" label="Estimated reach" optional error={errors.households_contacted}>
                  <Input id="report-reach" type="number" min="0" value={form.households_contacted} onChange={(e) => set('households_contacted', e.target.value)} disabled={saving} />
                </Field>
                <Field name="people_interested" htmlFor="report-responses" label="Reported responses" optional error={errors.people_interested}>
                  <Input id="report-responses" type="number" min="0" value={form.people_interested} onChange={(e) => set('people_interested', e.target.value)} disabled={saving} />
                </Field>
              </div>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</h4>
              <Field name="notes" htmlFor="report-notes" label="Notes" optional>
                <Textarea id="report-notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} disabled={saving} />
              </Field>
            </section>
          </div>

          {submitError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700" role="alert">{submitError}</p>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={requestClose} disabled={saving}>Cancel</Button>
            <Button onClick={submit} disabled={saving} className="bg-rose-600 hover:bg-rose-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saving ? 'Submitting...' : assisted ? 'Save Assisted Report' : 'Submit Report'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <DiscardChangesDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        onDiscard={() => { setConfirmDiscard(false); onOpenChange(false); }}
      />
    </>
  );
}