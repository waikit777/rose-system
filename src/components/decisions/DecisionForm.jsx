import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DECISION_OPTIONS } from '@/lib/decisions';
import { userDisplayName } from '@/lib/userName';

const empty = { event_id: '', decision_type: 'continue_outreach', decision_date: '', rationale: '', responsible_person_id: '', review_date: '' };

export default function DecisionForm({ open, onOpenChange, events, assignees, initial, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...empty, ...initial } : empty);
    setErrors({});
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    const e = {};
    if (!form.event_id) e.event_id = 'Select an event';
    if (!form.decision_date) e.decision_date = 'Select a decision date';
    if (!form.responsible_person_id) e.responsible_person_id = 'Select a responsible person';
    setErrors(e);
    if (Object.keys(e).length) return;
    onSubmit({
      event_id: form.event_id,
      decision_type: form.decision_type,
      decision_date: form.decision_date,
      rationale: form.rationale || null,
      responsible_person_id: form.responsible_person_id,
      review_date: form.review_date || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial?.id ? 'Edit Decision' : 'Record Decision'}</DialogTitle>
          <DialogDescription>Log an outreach decision against an event, with the reason and any follow-up review date.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Event</Label>
            <Select value={form.event_id} onValueChange={(v) => set('event_id', v)}>
              <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
              <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
            </Select>
            {errors.event_id && <p className="mt-1 text-xs text-rose-600">{errors.event_id}</p>}
          </div>
          <div>
            <Label>Action</Label>
            <Select value={form.decision_type} onValueChange={(v) => set('decision_type', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{DECISION_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Decision date</Label>
              <Input type="date" value={form.decision_date || ''} onChange={(e) => set('decision_date', e.target.value)} />
              {errors.decision_date && <p className="mt-1 text-xs text-rose-600">{errors.decision_date}</p>}
            </div>
            <div>
              <Label>Review date</Label>
              <Input type="date" value={form.review_date || ''} onChange={(e) => set('review_date', e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Responsible person</Label>
            <Select value={form.responsible_person_id} onValueChange={(v) => set('responsible_person_id', v)}>
              <SelectTrigger><SelectValue placeholder="Select responsible person" /></SelectTrigger>
              <SelectContent>{(assignees || []).map((a) => <SelectItem key={a.id} value={a.id}>{userDisplayName(a)}</SelectItem>)}</SelectContent>
            </Select>
            {errors.responsible_person_id && <p className="mt-1 text-xs text-rose-600">{errors.responsible_person_id}</p>}
          </div>
          <div>
            <Label>Reason</Label>
            <Textarea value={form.rationale || ''} onChange={(e) => set('rationale', e.target.value)} placeholder="Why this decision was taken…" />
          </div>
          <p className="rounded-lg bg-slate-50 p-3 text-xs text-muted-foreground">The coordinator owns this decision. The system does not decide outreach actions automatically. Community leaders can acknowledge the updated instructions.</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-rose-600 hover:bg-rose-700">{initial?.id ? 'Save' : 'Record decision'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}