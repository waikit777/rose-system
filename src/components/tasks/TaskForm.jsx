import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { userDisplayName } from '@/lib/userName';

const CHANNELS = ['Door-to-Door', 'Phone', 'Paper Form', 'Community Meeting', 'SMS/WhatsApp', 'Social Media', 'Email', 'Other'];
const STATUSES = ['assigned', 'in_progress', 'completed'];
const empty = { event_id: '', community_leader_id: '', title: '', description: '', due_date: '', status: 'assigned', outreach_channel: '' };

export default function TaskForm({ open, onOpenChange, initial, events, assignees, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const editing = !!initial;

  useEffect(() => {
    if (open) {
      setForm(initial ? { ...initial } : empty);
      setErrors({});
    }
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Task title is required';
    if (!form.event_id) e.event_id = 'Select an event';
    if (!form.community_leader_id) e.community_leader_id = 'Select a community leader';
    if (!form.due_date) e.due_date = 'Due date is required';
    if (!form.outreach_channel) e.outreach_channel = 'Select an outreach channel';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    onSubmit({ ...form });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{editing ? 'Edit Outreach Task' : 'Assign Outreach Task'}</DialogTitle></DialogHeader>
        <div className="space-y-5">
          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Assignment</h4>
            <div>
              <Label>Event</Label>
              <Select value={form.event_id} onValueChange={(v) => set('event_id', v)}>
                <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
                <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
              </Select>
              {errors.event_id && <p className="mt-1 text-xs text-rose-600">{errors.event_id}</p>}
            </div>
            <div>
              <Label>Community Leader</Label>
              <Select value={form.community_leader_id} onValueChange={(v) => set('community_leader_id', v)}>
                <SelectTrigger><SelectValue placeholder="Select leader" /></SelectTrigger>
                <SelectContent>{assignees.map((a) => <SelectItem key={a.id} value={a.id}>{userDisplayName(a)}</SelectItem>)}</SelectContent>
              </Select>
              {errors.community_leader_id && <p className="mt-1 text-xs text-rose-600">{errors.community_leader_id}</p>}
            </div>
            <div>
              <Label>Outreach Channel</Label>
              <Select value={form.outreach_channel} onValueChange={(v) => set('outreach_channel', v)}>
                <SelectTrigger><SelectValue placeholder="Select channel" /></SelectTrigger>
                <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
              {errors.outreach_channel && <p className="mt-1 text-xs text-rose-600">{errors.outreach_channel}</p>}
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Task Details</h4>
            <div>
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => set('title', e.target.value)} />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schedule &amp; Status</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Due date</Label>
                <Input type="date" value={form.due_date || ''} onChange={(e) => set('due_date', e.target.value)} />
                {errors.due_date && <p className="mt-1 text-xs text-rose-600">{errors.due_date}</p>}
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </section>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-rose-600 hover:bg-rose-700">{editing ? 'Save changes' : 'Assign task'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}