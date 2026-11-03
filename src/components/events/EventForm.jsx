import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import LeaderMultiSelect from '@/components/events/LeaderMultiSelect';
import EventImagePanel from '@/components/events/EventImagePanel';
import { EVENT_CATEGORIES } from '@/lib/eventCategories';
import { HK_DISTRICTS, VENUE_TYPES } from '@/lib/eventLocations';

const STATUSES = ['draft', 'planned', 'active', 'completed', 'cancelled'];
const empty = { title: '', description: '', event_category: '', district: '', venue_type: '', venue_name: '', event_date: '', location: '', capacity: '', status: 'planned', community_leader_ids: [], event_image_url: null, event_image_source: 'none', event_image_generated_at: null, event_image_prompt_summary: null };

export default function EventForm({ open, onOpenChange, initial, assignees, onSubmit }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const editing = !!initial;

  useEffect(() => {
    if (open) {
      setForm(initial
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
        : empty);
      setErrors({});
    }
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Event title is required';
    if (!form.event_date) e.event_date = 'Date is required';
    if (form.capacity === '') e.capacity = 'Capacity is required';
    else if (Number(form.capacity) <= 0) e.capacity = 'Capacity must be greater than zero';
    // Required for newly created events only — events that predate a field keep
    // "Not set" until a coordinator fills it in.
    if (!editing) {
      if (!form.event_category) e.event_category = 'Event category is required';
      if (!form.district) e.district = 'District is required';
      if (!form.venue_type) e.venue_type = 'Venue type is required';
      if (!form.venue_name.trim()) e.venue_name = 'Venue name is required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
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
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{editing ? 'Edit Event' : 'Create Event'}</DialogTitle></DialogHeader>
        <div className="space-y-5">
          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Event Details</h4>
            <div>
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => set('title', e.target.value)} />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
            </div>
            <div>
              <Label>Event Category</Label>
              <Select value={form.event_category || ''} onValueChange={(v) => set('event_category', v)}>
                <SelectTrigger><SelectValue placeholder={editing ? 'Not set' : 'Select a category'} /></SelectTrigger>
                <SelectContent>
                  {EVENT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.event_category && <p className="mt-1 text-xs text-rose-600">{errors.event_category}</p>}
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schedule &amp; Location</h4>
            <div>
              <Label>Date</Label>
              <Input type="date" value={form.event_date || ''} onChange={(e) => set('event_date', e.target.value)} />
              {errors.event_date && <p className="mt-1 text-xs text-rose-600">{errors.event_date}</p>}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label>District</Label>
                <Select value={form.district || ''} onValueChange={(v) => set('district', v)}>
                  <SelectTrigger><SelectValue placeholder={editing ? 'Not set' : 'Select a district'} /></SelectTrigger>
                  <SelectContent>
                    {HK_DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.district && <p className="mt-1 text-xs text-rose-600">{errors.district}</p>}
              </div>
              <div>
                <Label>Venue Type</Label>
                <Select value={form.venue_type || ''} onValueChange={(v) => set('venue_type', v)}>
                  <SelectTrigger><SelectValue placeholder={editing ? 'Not set' : 'Select a venue type'} /></SelectTrigger>
                  <SelectContent>
                    {VENUE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.venue_type && <p className="mt-1 text-xs text-rose-600">{errors.venue_type}</p>}
              </div>
            </div>
            <div>
              <Label>Venue / Location Name</Label>
              <Input value={form.venue_name || ''} onChange={(e) => set('venue_name', e.target.value)} placeholder="e.g. Sha Tin Community Centre" />
              {errors.venue_name && <p className="mt-1 text-xs text-rose-600">{errors.venue_name}</p>}
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Capacity &amp; Status</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Capacity</Label>
                <Input type="number" min="1" value={form.capacity ?? ''} onChange={(e) => set('capacity', e.target.value)} />
                {errors.capacity && <p className="mt-1 text-xs text-rose-600">{errors.capacity}</p>}
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Community Leaders</h4>
            <p className="text-xs text-muted-foreground">Assign one or more leaders to cover this event.</p>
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
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-rose-600 hover:bg-rose-700">{editing ? 'Save changes' : 'Create event'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}