import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Field from '@/components/forms/Field';
import DiscardChangesDialog from '@/components/forms/DiscardChangesDialog';
import { focusFirstError, friendlyError, numberError } from '@/lib/formErrors';
import { Loader2 } from 'lucide-react';

const LEVELS = ['high', 'medium', 'low'];
const STATUSES = ['Active', 'Cancelled', 'Corrected'];
const empty = { event_id: '', interest_level: 'medium', status: 'Active', promotional_reach: '', confirmed_interest: '', recorded_date: '', notes: '' };
const ORDER = ['event_id', 'recorded_date', 'promotional_reach', 'confirmed_interest'];

export default function InterestForm({ open, onOpenChange, events, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [snapshot, setSnapshot] = useState(JSON.stringify(empty));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(empty);
      setSnapshot(JSON.stringify(empty));
      setErrors({});
      setSubmitError('');
      setConfirmDiscard(false);
    }
  }, [open]);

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
    if (!form.event_id) e.event_id = 'Select an event.';
    const reach = numberError(form.promotional_reach, 'Promotional reach');
    if (reach) e.promotional_reach = reach;
    const confirmed = numberError(form.confirmed_interest, 'Confirmed interest');
    if (confirmed) e.confirmed_interest = confirmed;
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
        event_id: form.event_id,
        interest_level: form.interest_level,
        status: form.status,
        promotional_reach: form.promotional_reach === '' ? null : Number(form.promotional_reach),
        confirmed_interest: form.confirmed_interest === '' ? null : Number(form.confirmed_interest),
        recorded_date: form.recorded_date || null,
        notes: form.notes || null,
      });
    } catch (err) {
      setSubmitError(friendlyError(err, 'The interest record could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>New Interest Record</DialogTitle></DialogHeader>
          <div className="space-y-5">
            <p className="text-xs text-muted-foreground">A coded reference is generated automatically. No personal details are stored.</p>
            <p className="-mt-3 text-xs text-muted-foreground">Fields marked <span className="text-rose-600">*</span> are required.</p>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Record Details</h4>
              <Field name="event_id" label="Event" required error={errors.event_id}>
                <Select value={form.event_id} onValueChange={(v) => set('event_id', v)} disabled={saving}>
                  <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
                  <SelectContent>{events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field name="status" label="Status">
                  <Select value={form.status} onValueChange={(v) => set('status', v)} disabled={saving}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field name="interest_level" label="Interest level">
                  <Select value={form.interest_level} onValueChange={(v) => set('interest_level', v)} disabled={saving}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
              <Field name="recorded_date" htmlFor="interest-date" label="Recorded date" optional>
                <Input id="interest-date" type="date" value={form.recorded_date} onChange={(e) => set('recorded_date', e.target.value)} disabled={saving} />
              </Field>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Reach &amp; Interest</h4>
              <p className="text-xs text-muted-foreground">Leave blank if unknown. Promotional reach is kept separate from confirmed interest.</p>
              <div className="grid grid-cols-2 gap-3">
                <Field name="promotional_reach" htmlFor="interest-reach" label="Promotional reach" optional error={errors.promotional_reach}>
                  <Input id="interest-reach" type="number" min="0" value={form.promotional_reach} onChange={(e) => set('promotional_reach', e.target.value)} disabled={saving} />
                </Field>
                <Field name="confirmed_interest" htmlFor="interest-confirmed" label="Confirmed interest" optional error={errors.confirmed_interest}>
                  <Input id="interest-confirmed" type="number" min="0" value={form.confirmed_interest} onChange={(e) => set('confirmed_interest', e.target.value)} disabled={saving} />
                </Field>
              </div>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</h4>
              <Field name="notes" htmlFor="interest-notes" label="Notes" optional>
                <Textarea id="interest-notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} disabled={saving} />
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
              {saving ? 'Saving...' : 'Add Interest Record'}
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