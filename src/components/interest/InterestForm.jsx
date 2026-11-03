import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const LEVELS = ['high', 'medium', 'low'];
const STATUSES = ['Active', 'Cancelled', 'Corrected'];
const empty = { event_id: '', interest_level: 'medium', status: 'Active', promotional_reach: '', confirmed_interest: '', recorded_date: '', notes: '' };

export default function InterestForm({ open, onOpenChange, events, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) { setForm(empty); setErrors({}); }
  }, [open]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.event_id) e.event_id = 'Select an event';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    onSubmit({
      event_id: form.event_id,
      interest_level: form.interest_level,
      status: form.status,
      promotional_reach: form.promotional_reach === '' ? null : Number(form.promotional_reach),
      confirmed_interest: form.confirmed_interest === '' ? null : Number(form.confirmed_interest),
      recorded_date: form.recorded_date || null,
      notes: form.notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>New Interest Record</DialogTitle></DialogHeader>
        <div className="space-y-5">
          <p className="text-xs text-muted-foreground">A coded reference is generated automatically. No personal details are stored.</p>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Record Details</h4>
            <div>
              <Label>Event</Label>
              <Select value={form.event_id} onValueChange={(v) => set('event_id', v)}>
                <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
                <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
              </Select>
              {errors.event_id && <p className="mt-1 text-xs text-rose-600">{errors.event_id}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Interest level</Label>
                <Select value={form.interest_level} onValueChange={(v) => set('interest_level', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Recorded date</Label>
              <Input type="date" value={form.recorded_date} onChange={(e) => set('recorded_date', e.target.value)} />
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Reach &amp; Interest (optional)</h4>
            <p className="text-xs text-muted-foreground">Leave blank if unknown. Promotional reach is kept separate from confirmed interest.</p>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Promotional reach</Label><Input type="number" min="0" value={form.promotional_reach} onChange={(e) => set('promotional_reach', e.target.value)} /></div>
              <div><Label>Confirmed interest</Label><Input type="number" min="0" value={form.confirmed_interest} onChange={(e) => set('confirmed_interest', e.target.value)} /></div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</h4>
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </section>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-rose-600 hover:bg-rose-700">Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}