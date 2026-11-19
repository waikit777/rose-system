import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Field from '@/components/forms/Field';
import DiscardChangesDialog from '@/components/forms/DiscardChangesDialog';
import { focusFirstError, friendlyError, numberError } from '@/lib/formErrors';
import { Loader2 } from 'lucide-react';

const CHANNELS = ['Door-to-Door', 'Phone', 'Paper Form', 'Community Meeting', 'SMS/WhatsApp', 'Social Media', 'Email', 'Other'];
const blank = { report_date: '', outreach_channel: '', households_contacted: '', people_interested: '', notes: '' };
const ORDER = ['report_date', 'outreach_channel', 'households_contacted', 'people_interested'];

// A Community Leader editing their own report. The task, event link, creator and
// reporting method are shown read-only: only the report content is editable.
export default function ReportEditDialog({ report, open, onOpenChange, taskTitle, onSubmit }) {
  const [form, setForm] = useState(blank);
  const [snapshot, setSnapshot] = useState(JSON.stringify(blank));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (open && report) {
      const next = {
        report_date: report.report_date ? String(report.report_date).slice(0, 10) : '',
        outreach_channel: report.outreach_channel || '',
        households_contacted: report.households_contacted == null ? '' : String(report.households_contacted),
        people_interested: report.people_interested == null ? '' : String(report.people_interested),
        notes: report.notes || '',
      };
      setForm(next);
      setSnapshot(JSON.stringify(next));
      setErrors({});
      setSubmitError('');
      setConfirmDiscard(false);
    }
  }, [open, report]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => {
      if (!e[k]) return e;
      const next = { ...e };
      delete next[k];
      return next;
    });
  };
  const num = (v) => (v === '' ? null : Number(v));

  const dirty = JSON.stringify(form) !== snapshot;

  const requestClose = () => {
    if (saving) return;
    if (dirty) { setConfirmDiscard(true); return; }
    onOpenChange(false);
  };

  const validate = () => {
    const e = {};
    if (!form.report_date) e.report_date = 'Select the activity date.';
    if (!form.outreach_channel) e.outreach_channel = 'Select an outreach channel.';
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
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit({
        report_date: form.report_date,
        outreach_channel: form.outreach_channel,
        households_contacted: num(form.households_contacted),
        people_interested: num(form.people_interested),
        notes: form.notes || null,
      });
    } catch (err) {
      setSubmitError(friendlyError(err, 'The report could not be updated. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Outreach Report</DialogTitle>
            <DialogDescription>Update the details of your outreach report. The report is marked as updated after saving.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <section className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Report</h4>
              <p className="text-sm text-muted-foreground">Task: <span className="font-medium text-foreground">{report ? taskTitle(report.outreach_task_id) : ''}</span></p>
              <p className="text-xs text-muted-foreground">The task, event link, original creator and reporting method stay unchanged.</p>
              <p className="text-xs text-muted-foreground">Fields marked <span className="text-rose-600">*</span> are required.</p>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Activity</h4>
              <div className="grid grid-cols-2 gap-3">
                <Field name="report_date" htmlFor="report-edit-date" label="Activity date" required error={errors.report_date}>
                  <Input id="report-edit-date" type="date" value={form.report_date} onChange={(e) => set('report_date', e.target.value)} disabled={saving} />
                </Field>
                <Field name="outreach_channel" label="Outreach channel" required error={errors.outreach_channel}>
                  <Select value={form.outreach_channel} onValueChange={(v) => set('outreach_channel', v)} disabled={saving}>
                    <SelectTrigger><SelectValue placeholder="Select channel" /></SelectTrigger>
                    <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Responses</h4>
              <p className="text-xs text-muted-foreground">Leave blank if unknown. Unknown values are preserved, not converted to zero.</p>
              <div className="grid grid-cols-2 gap-3">
                <Field name="households_contacted" htmlFor="report-edit-reach" label="Estimated reach" optional error={errors.households_contacted}>
                  <Input id="report-edit-reach" type="number" min="0" value={form.households_contacted} onChange={(e) => set('households_contacted', e.target.value)} disabled={saving} />
                </Field>
                <Field name="people_interested" htmlFor="report-edit-responses" label="Reported responses" optional error={errors.people_interested}>
                  <Input id="report-edit-responses" type="number" min="0" value={form.people_interested} onChange={(e) => set('people_interested', e.target.value)} disabled={saving} />
                </Field>
              </div>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</h4>
              <Field name="notes" htmlFor="report-edit-notes" label="Notes" optional>
                <Textarea id="report-edit-notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} disabled={saving} />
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
              {saving ? 'Saving...' : 'Update Report'}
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