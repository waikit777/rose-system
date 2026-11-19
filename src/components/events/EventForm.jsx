import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import LeaderMultiSelect from '@/components/events/LeaderMultiSelect';
import EventImagePanel from '@/components/events/EventImagePanel';
import Field from '@/components/forms/Field';
import DiscardChangesDialog from '@/components/forms/DiscardChangesDialog';
import { focusFirstError, friendlyError } from '@/lib/formErrors';
import { EVENT_CATEGORIES } from '@/lib/eventCategories';
import { HK_DISTRICTS, VENUE_TYPES } from '@/lib/eventLocations';
import { Loader2 } from 'lucide-react';

const STATUSES = ['draft', 'planned', 'active', 'completed', 'cancelled'];
const empty = { title: '', description: '', event_category: '', district: '', venue_type: '', venue_name: '', event_date: '', location: '', capacity: '', status: 'planned', community_leader_ids: [], event_image_url: null, event_image_source: 'none', event_image_generated_at: null, event_image_prompt_summary: null };
const ORDER = ['title', 'event_category', 'event_date', 'district', 'venue_type', 'venue_name', 'capacity'];

export default function EventForm({ open, onOpenChange, initial, assignees, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [snapshot, setSnapshot] = useState(JSON.stringify(empty));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const editing = !!initial;

  useEffect(() => {
    if (open) {
      const next = initial
        ? {
            ...initial,
            capacity: initial.capacity ?? '',
            community_leader_ids: initial.community_leader_ids || [],
            event_category: initial.event_category || '',
            district: initial.district || '',
            venue_type: initial.venue_type || '',
            venue_name: initial.venue_name || '',
            event_image_url: initial.event_image_url || null,
            event_image_source: initial.event_image_url ? (initial.event_image_source || 'upload') : 'none',
            event_image_generated_at: initial.event_image_generated_at || null,
            event_image_prompt_summary: initial.event_image_prompt_summary || null,
          }
        : empty;
      setForm(next);
      setSnapshot(JSON.stringify(next));
      setErrors({});
      setSubmitError('');
      setConfirmDiscard(false);
    }
  }, [open, initial]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    // Clear a field's error as soon as the user edits it again.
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
    if (!form.title.trim()) e.title = 'Enter an event title.';
    if (!form.event_date) e.event_date = 'Select an event date.';
    if (String(form.capacity).trim() === '') e.capacity = 'Enter a capacity.';
    else if (!Number.isFinite(Number(form.capacity)) || Number(form.capacity) <= 0) e.capacity = 'Capacity must be greater than 0.';
    // Required for newly created events only — events that predate a field keep
    // "Not set" until a coordinator fills it in.
    if (!editing) {
      if (!form.event_category) e.event_category = 'Select an event category.';
      if (!form.district) e.district = 'Select a district.';
      if (!form.venue_type) e.venue_type = 'Select a venue type.';
      if (!form.venue_name.trim()) e.venue_name = 'Enter a venue or location name.';
    }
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
      ...form,
      capacity: Number(form.capacity),
      event_category: form.event_category || null,
      district: form.district || null,
      venue_type: form.venue_type || null,
      venue_name: (form.venue_name || '').trim() || null,
      // Only one picture is attached: its reference, how it was obtained, and
      // (for a generated cover) when and from which event details.
      event_image_url: form.event_image_url || null,
      event_image_source: form.event_image_url ? (form.event_image_source || 'upload') : 'none',
      event_image_generated_at: form.event_image_url ? (form.event_image_generated_at || null) : null,
      event_image_prompt_summary: form.event_image_url ? (form.event_image_prompt_summary || null) : null,
    };
    // The legacy free-text location is only kept on events that already have it.
    if (!payload.location) delete payload.location;
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit(payload);
    } catch (err) {
      setSubmitError(friendlyError(err, 'The event could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Event' : 'Create Event'}</DialogTitle>
            <DialogDescription>
              Set the event details, service capacity and assigned community leaders. Fields marked <span className="text-rose-600">*</span> are required.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Event Details</h4>
              <Field name="title" htmlFor="event-title" label="Title" required error={errors.title}>
                <Input id="event-title" value={form.title} onChange={(e) => set('title', e.target.value)} disabled={saving} />
              </Field>
              <Field name="description" htmlFor="event-description" label="Description" optional>
                <Textarea id="event-description" value={form.description || ''} onChange={(e) => set('description', e.target.value)} disabled={saving} />
              </Field>
              <Field name="event_category" label="Event Category" required={!editing} optional={editing} error={errors.event_category}>
                <Select value={form.event_category || ''} onValueChange={(v) => set('event_category', v)} disabled={saving}>
                  <SelectTrigger><SelectValue placeholder={editing ? 'Not set' : 'Select a category'} /></SelectTrigger>
                  <SelectContent>
                    {EVENT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schedule &amp; Location</h4>
              <Field name="event_date" htmlFor="event-date" label="Date" required error={errors.event_date}>
                <Input id="event-date" type="date" value={form.event_date || ''} onChange={(e) => set('event_date', e.target.value)} disabled={saving} />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field name="district" label="District" required={!editing} optional={editing} error={errors.district}>
                  <Select value={form.district || ''} onValueChange={(v) => set('district', v)} disabled={saving}>
                    <SelectTrigger><SelectValue placeholder={editing ? 'Not set' : 'Select a district'} /></SelectTrigger>
                    <SelectContent>
                      {HK_DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field name="venue_type" label="Venue Type" required={!editing} optional={editing} error={errors.venue_type}>
                  <Select value={form.venue_type || ''} onValueChange={(v) => set('venue_type', v)} disabled={saving}>
                    <SelectTrigger><SelectValue placeholder={editing ? 'Not set' : 'Select a venue type'} /></SelectTrigger>
                    <SelectContent>
                      {VENUE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field name="venue_name" htmlFor="event-venue" label="Venue / Location Name" required={!editing} optional={editing} error={errors.venue_name}>
                <Input id="event-venue" value={form.venue_name || ''} onChange={(e) => set('venue_name', e.target.value)} placeholder="e.g. Sha Tin Community Centre" disabled={saving} />
              </Field>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Capacity &amp; Status</h4>
              <div className="grid grid-cols-2 gap-3">
                <Field name="capacity" htmlFor="event-capacity" label="Capacity" required error={errors.capacity}>
                  <Input id="event-capacity" type="number" min="1" value={form.capacity ?? ''} onChange={(e) => set('capacity', e.target.value)} disabled={saving} />
                </Field>
                <Field name="status" label="Status">
                  <Select value={form.status} onValueChange={(v) => set('status', v)} disabled={saving}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Community Leaders</h4>
              <p className="text-xs text-muted-foreground">Assign one or more leaders to cover this event (optional).</p>
              <LeaderMultiSelect assignees={assignees || []} selected={form.community_leader_ids} onChange={(ids) => set('community_leader_ids', ids)} />
            </section>

            <section className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Event Picture</h4>
              <EventImagePanel
                values={{
                  title: form.title,
                  description: form.description,
                  event_category: form.event_category,
                  district: form.district,
                  venue_type: form.venue_type,
                  venue_name: form.venue_name,
                }}
                image={form.event_image_url
                  ? {
                      url: form.event_image_url,
                      source: form.event_image_source || 'upload',
                      generated_at: form.event_image_generated_at || null,
                      prompt_summary: form.event_image_prompt_summary || null,
                    }
                  : null}
                onChange={(next) => setForm((f) => ({
                  ...f,
                  event_image_url: next?.url || null,
                  event_image_source: next?.url ? (next.source || 'upload') : 'none',
                  event_image_generated_at: next?.url ? (next.generated_at || null) : null,
                  event_image_prompt_summary: next?.url ? (next.prompt_summary || null) : null,
                }))}
              />
            </section>
          </div>

          {submitError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700" role="alert">{submitError}</p>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={requestClose} disabled={saving}>Cancel</Button>
            <Button onClick={submit} disabled={saving} className="bg-rose-600 hover:bg-rose-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Event'}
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