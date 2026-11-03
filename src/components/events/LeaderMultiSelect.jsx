import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { userDisplayName } from '@/lib/userName';

export default function LeaderMultiSelect({ assignees, selected, onChange }) {
  const toggle = (id) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  return (
    <div className="max-h-40 overflow-y-auto rounded-lg border border-input p-1">
      {assignees.length === 0 ? (
        <p className="px-2 py-2 text-sm text-muted-foreground">No community leaders available.</p>
      ) : assignees.map((a) => (
        <label key={a.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted">
          <Checkbox checked={selected.includes(a.id)} onCheckedChange={() => toggle(a.id)} />
          <span className="text-sm">{userDisplayName(a)}</span>
        </label>
      ))}
    </div>
  );
}