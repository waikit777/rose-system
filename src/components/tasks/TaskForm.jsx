import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Field from '@/components/forms/Field';
import DiscardChangesDialog from '@/components/forms/DiscardChangesDialog';
import { focusFirstError, friendlyError } from '@/lib/formErrors';
import { userDisplayName } from '@/lib/userName';
import { Loader2 } from 'lucide-react';

const CHANNELS = ['Door-to-Door', 'Phone', 'Paper Form', 'Community Meeting', 'SMS/WhatsApp', 'Social Media', 'Email', 'Other'];
const STATUSES = ['assigned', 'in_progress', 'completed'];
const empty = { event_id: '', community_leader_id: '', title: '', description: '', due_date: '', status: 'assigned', outreach_channel: '' };
const ORDER = ['event_id', 'community_leader_id', 'outreach_channel', 'title', 'due_date'];

export default function TaskForm({ open, onOpenChange, initial, events, assignees, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [snapshot, setSnapshot] = useState(JSON.stringify(empty));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const editing = !!initial;

  useEffect(() => {
    if (open) {
      const next = initial ? { ...initial } : empty;
      setForm(next);
      setSnapshot(JSON.stringify(next));
      setErrors({});
      setSubmitError('');
      setConfirmDiscard(false);
    }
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

  const dirty = JSON.stringify(form) !== snapshot;

  const requestClose = () => {
    if (saving) return;
    if (dirty) { setConfirmDiscard(true); return; }
    onOpenChange(false);
  };

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Enter a task title.';
    if (!form.event_id) e.event_id = 'Select an event.';
    if (!form.community_leader_id) e.community_leader_id = 'Select a community leader.';
    if (!form.due_date) e.due_date = 'Select a due date.';
    if (!form.outreach_channel) e.outreach_channel = 'Select an outreach channel.';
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
      await onSubmit({ ...form });
    } catch (err) {
      setSubmitError(friendlyError(err, 'The task could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Outreach Task' : 'Assign Outreach Task'}</DialogTitle>
            <DialogDescription>
              Assign outreach work to a community leader. Fields marked <span className="text-rose-600">*</span> are required.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Assignment</h4>
              <Field name="event_id" label="Event" required error={errors.event_id}>
                <Select value={form.event_id} onValueChange={(v) => set('event_id', v)} disabled={saving}>
                  <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
                  <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field name="community_leader_id" label="Community Leader" required error={errors.community_leader_id}>
                <Select value={form.community_leader_id} onValueChange={(v) => set('community_leader_id', v)} disabled={saving}>
                  <SelectTrigger><SelectValue placeholder="Select leader" /></SelectTrigger>
                  <SelectContent>{assignees.map((a) => <SelectItem key={a.id} value={a.id}>{userDisplayName(a)}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field name="outreach_channel" label="Outreach Channel" required error={errors.outreach_channel}>
                <Select value={form.outreach_channel} onValueChange={(v) => set('outreach_channel', v)} disabled={saving}>
                  <SelectTrigger><SelectValue placeholder="Select channel" /></SelectTrigger>
                  <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Task Details</h4>
              <Field name="title" htmlFor="task-title" label="Title" required error={errors.title}>
                <Input id="task-title" value={form.title} onChange={(e) => set('title', e.target.value)} disabled={saving} />
              </Field>
              <Field name="description" htmlFor="task-description" label="Description" optional>
                <Textarea id="task-description" value={form.description || ''} onChange={(e) => set('description', e.target.value)} disabled={saving} />
              </Field>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schedule &amp; Status</h4>
              <div className="grid grid-cols-2 gap-3">
                <Field name="due_date" htmlFor="task-due" label="Due date" required error={errors.due_date}>
                  <Input id="task-due" type="date" value={form.due_date || ''} onChange={(e) => set('due_date', e.target.value)} disabled={saving} />
                </Field>
                <Field name="status" label="Status">
                  <Select value={form.status} onValueChange={(v) => set('status', v)} disabled={saving}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
            </section>
          </div>

          {submitError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700" role="alert">{submitError}</p>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={requestClose} disabled={saving}>Cancel</Button>
            <Button onClick={submit} disabled={saving} className="bg-rose-600 hover:bg-rose-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Assign Task'}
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