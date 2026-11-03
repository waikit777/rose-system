import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { isDerivedTotal, totalArrivalsFrom, validateOutcome } from '@/lib/attendanceTotals';

// Attendance outcome entry.
//
// Walk-ins are entered here; Total arrivals is calculated from the event's QR
// check-ins plus those walk-ins once check-in data exists, and is shown
// read-only. Once check-in data exists the total is also calculated by the
// server, so the value sent from this form is ignored. Served and not served
// are recorded together and must add up to Total arrivals.

const empty = { event_id: '', total_arrivals: '', walk_ins: '', people_served: '', unmet_demand: '', recorded_date: '', notes: '' };
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

export default function AttendanceForm({ open, onOpenChange, events, initial, summariesByEvent = {}, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});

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
    setErrors({});
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const summary = summariesByEvent[form.event_id] || null;
  const checkedIn = summary ? summary.checked_in : 0;
  // An event that records individual walk-ins counts those, so its walk-in
  // figure is not editable here; every other event keeps the manual figure.
  const individualWalkIns = summary ? summary.walk_ins_source === 'individual' : false;
  const walkInValue = individualWalkIns ? (summary?.individual_walk_ins ?? 0) : form.walk_ins;
  const derived = isDerivedTotal(checkedIn, individualWalkIns);
  const total = derived ? totalArrivalsFrom(checkedIn, walkInValue) : num(form.total_arrivals);

  const validate = () => {
    const e = {};
    if (!form.event_id) e.event_id = 'Select an event';
    if (!form.recorded_date) e.recorded_date = 'Recorded date is required';
    Object.assign(e, validateOutcome({
      walk_ins: walkInValue,
      people_served: form.people_served,
      unmet_demand: form.unmet_demand,
      total,
    }));
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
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
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Attendance' : 'Record Attendance'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Event</Label>
            <Select value={form.event_id} onValueChange={(v) => set('event_id', v)}>
              <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
              <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
            </Select>
            {errors.event_id && <p className="mt-1 text-xs text-rose-600">{errors.event_id}</p>}
          </div>

          {derived && (
            <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
              <p className="font-medium">Total checked in: {checkedIn}</p>
              <p className="mt-1">Total arrivals is calculated from the check-ins (QR and manual) plus walk-ins, so it is not entered here.</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Walk-ins</Label>
              {individualWalkIns ? (
                <>
                  <div className="flex h-9 items-center rounded-md border bg-muted px-3 text-sm font-medium">{walkInValue}</div>
                  <p className="mt-1 text-xs text-muted-foreground">Counted from this event's individual walk-in records.</p>
                </>
              ) : (
                <Input type="number" min="0" step="1" value={form.walk_ins} onChange={(e) => set('walk_ins', e.target.value)} />
              )}
              {errors.walk_ins && <p className="mt-1 text-xs text-rose-600">{errors.walk_ins}</p>}
            </div>
            <div>
              <Label>Total arrivals</Label>
              {derived ? (
                <>
                  <div className="flex h-9 items-center rounded-md border bg-muted px-3 text-sm font-medium">{total}</div>
                  <p className="mt-1 text-xs text-muted-foreground">Calculated: {checkedIn} checked in + {num(walkInValue) || 0} walk-ins</p>
                </>
              ) : (
                <Input type="number" min="0" step="1" value={form.total_arrivals} onChange={(e) => set('total_arrivals', e.target.value)} placeholder="Unknown if blank" />
              )}
            </div>
            <div>
              <Label>Served</Label>
              <Input type="number" min="0" step="1" value={form.people_served} onChange={(e) => set('people_served', e.target.value)} />
              {errors.people_served && <p className="mt-1 text-xs text-rose-600">{errors.people_served}</p>}
            </div>
            <div>
              <Label>Not served</Label>
              <Input type="number" min="0" step="1" value={form.unmet_demand} onChange={(e) => set('unmet_demand', e.target.value)} />
              {errors.unmet_demand && <p className="mt-1 text-xs text-rose-600">{errors.unmet_demand}</p>}
            </div>
          </div>

          <div>
            <Label>Recorded date</Label>
            <Input type="date" value={form.recorded_date || ''} onChange={(e) => set('recorded_date', e.target.value)} />
            {errors.recorded_date && <p className="mt-1 text-xs text-rose-600">{errors.recorded_date}</p>}
          </div>
          <div><Label>Notes</Label><Textarea value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} /></div>
          <p className="rounded-lg bg-slate-50 p-3 text-xs text-muted-foreground">
            Walk-ins are people who arrived without registering. Total arrivals is Total checked in (QR and manual) plus Walk-ins. Events that keep
            individual walk-in records count those, so the walk-in field here only applies where no individual records exist. Served and not served
            describe all arrivals, so record them together and make sure they add up to Total arrivals. Leave them blank while the outcome is not
            known yet — it stays unknown, never zero.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-rose-600 hover:bg-rose-700">{initial?.id ? 'Save' : 'Record'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}