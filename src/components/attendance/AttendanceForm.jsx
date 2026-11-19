import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Field from '@/components/forms/Field';
import DiscardChangesDialog from '@/components/forms/DiscardChangesDialog';
import { focusFirstError, friendlyError } from '@/lib/formErrors';
import { isDerivedTotal, totalArrivalsFrom, validateOutcome } from '@/lib/attendanceTotals';
import { Loader2 } from 'lucide-react';

// Attendance outcome entry.
//
// Walk-ins are entered here; Total arrivals is calculated from the event's QR
// check-ins plus those walk-ins once check-in data exists, and is shown
// read-only. Once check-in data exists the total is also calculated by the
// server, so the value sent from this form is ignored. Served and not served
// are recorded together and must add up to Total arrivals.

const empty = { event_id: '', total_arrivals: '', walk_ins: '', people_served: '', unmet_demand: '', recorded_date: '', notes: '' };
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
const ORDER = ['event_id', 'walk_ins', 'people_served', 'unmet_demand', 'recorded_date'];

export default function AttendanceForm({ open, onOpenChange, events, initial, summariesByEvent = {}, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [snapshot, setSnapshot] = useState(JSON.stringify(empty));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (!open) return;
    const init = { ...empty };
    if (initial) {
      init.event_id = initial.event_id || '';
      init.total_arrivals = initial.total_arrivals ?? '';
      init.walk_ins = initial.walk_ins ?? '';
      init.people_served = initial.people_served ?? '';
      init.unmet_demand = initial.unmet_demand ?? '';
      init.recorded_date = initial.recorded_date || '';
      init.notes = initial.notes || '';
    }
    setForm(init);
    setSnapshot(JSON.stringify(init));
    setErrors({});
    setSubmitError('');
    setConfirmDiscard(false);
  }, [open, initial]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => {
      if (!e[k]) return e;
      const next = { ...e };
      delete next[k];
      return next;
    });
  };

  const summary = summariesByEvent[form.event_id] || null;
  const checkedIn = summary ? summary.checked_in : 0;
  // An event that records individual walk-ins counts those, so its walk-in
  // figure is not editable here; every other event keeps the manual figure.
  const individualWalkIns = summary ? summary.walk_ins_source === 'individual' : false;
  const walkInValue = individualWalkIns ? (summary?.individual_walk_ins ?? 0) : form.walk_ins;
  const derived = isDerivedTotal(checkedIn, individualWalkIns);
  const total = derived ? totalArrivalsFrom(checkedIn, walkInValue) : num(form.total_arrivals);

  const dirty = JSON.stringify(form) !== snapshot;

  const requestClose = () => {
    if (saving) return;
    if (dirty) { setConfirmDiscard(true); return; }
    onOpenChange(false);
  };

  const validate = () => {
    const e = {};
    if (!form.event_id) e.event_id = 'Select an event.';
    if (!form.recorded_date) e.recorded_date = 'Select the recorded date.';
    Object.assign(e, validateOutcome({
      walk_ins: walkInValue,
      people_served: form.people_served,
      unmet_demand: form.unmet_demand,
      total,
    }));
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
      event_id: form.event_id,
      people_served: num(form.people_served),
      unmet_demand: num(form.unmet_demand),
      recorded_date: form.recorded_date,
      notes: form.notes || null,
    };
    // A walk-in figure is only sent for events that still use the manual value.
    // Where individual walk-in records exist the server counts those and the
    // recorded legacy figure is left untouched.
    if (!individualWalkIns) payload.walk_ins = num(form.walk_ins);
    // Total arrivals is calculated on the server whenever arrival data exists;
    // only a manually recorded total is sent.
    if (!derived) payload.total_arrivals = num(form.total_arrivals);
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit(payload);
    } catch (err) {
      setSubmitError(friendlyError(err, 'The attendance outcome could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{initial?.id ? 'Edit Attendance' : 'Record Attendance'}</DialogTitle>
            <DialogDescription>
              Record the attendance outcome for an event. Fields marked <span className="text-rose-600">*</span> are required.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field name="event_id" label="Event" required error={errors.event_id}>
              <Select value={form.event_id} onValueChange={(v) => set('event_id', v)} disabled={saving}>
                <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
                <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
              </Select>
            </Field>

            {derived && (
              <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
                <p className="font-medium">Total checked in: {checkedIn}</p>
                <p className="mt-1">Total arrivals is calculated from the check-ins (QR and manual) plus walk-ins, so it is not entered here.</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field name="walk_ins" htmlFor="attendance-walkins" label="Walk-ins" optional error={errors.walk_ins}>
                {individualWalkIns ? (
                  <>
                    <div className="flex h-9 items-center rounded-md border bg-muted px-3 text-sm font-medium">{walkInValue}</div>
                    <p className="mt-1 text-xs text-muted-foreground">Counted from this event's individual walk-in records.</p>
                  </>
                ) : (
                  <Input id="attendance-walkins" type="number" min="0" step="1" value={form.walk_ins} onChange={(e) => set('walk_ins', e.target.value)} disabled={saving} />
                )}
              </Field>
              <Field name="total_arrivals" htmlFor="attendance-total" label="Total arrivals" optional>
                {derived ? (
                  <>
                    <div className="flex h-9 items-center rounded-md border bg-muted px-3 text-sm font-medium">{total}</div>
                    <p className="mt-1 text-xs text-muted-foreground">Calculated: {checkedIn} checked in + {num(walkInValue) || 0} walk-ins</p>
                  </>
                ) : (
                  <Input id="attendance-total" type="number" min="0" step="1" value={form.total_arrivals} onChange={(e) => set('total_arrivals', e.target.value)} placeholder="Unknown if blank" disabled={saving} />
                )}
              </Field>
              <Field name="people_served" htmlFor="attendance-served" label="Served" optional error={errors.people_served}>
                <Input id="attendance-served" type="number" min="0" step="1" value={form.people_served} onChange={(e) => set('people_served', e.target.value)} disabled={saving} />
              </Field>
              <Field name="unmet_demand" htmlFor="attendance-not-served" label="Not served" optional error={errors.unmet_demand}>
                <Input id="attendance-not-served" type="number" min="0" step="1" value={form.unmet_demand} onChange={(e) => set('unmet_demand', e.target.value)} disabled={saving} />
              </Field>
            </div>

            <Field name="recorded_date" htmlFor="attendance-date" label="Recorded date" required error={errors.recorded_date}>
              <Input id="attendance-date" type="date" value={form.recorded_date || ''} onChange={(e) => set('recorded_date', e.target.value)} disabled={saving} />
            </Field>
            <Field name="notes" htmlFor="attendance-notes" label="Notes" optional>
              <Textarea id="attendance-notes" value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} disabled={saving} />
            </Field>
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-muted-foreground">
              Walk-ins are people who arrived without registering. Total arrivals is Total checked in (QR and manual) plus Walk-ins. Events that keep
              individual walk-in records count those, so the walk-in field here only applies where no individual records exist. Served and not served
              describe all arrivals, so record them together and make sure they add up to Total arrivals. Leave them blank while the outcome is not
              known yet — it stays unknown, never zero.
            </p>
          </div>

          {submitError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700" role="alert">{submitError}</p>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={requestClose} disabled={saving}>Cancel</Button>
            <Button onClick={submit} disabled={saving} className="bg-rose-600 hover:bg-rose-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : initial?.id ? 'Save Changes' : 'Record Attendance'}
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