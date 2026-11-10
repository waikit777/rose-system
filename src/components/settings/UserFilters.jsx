import React from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROLE_OPTIONS } from '@/lib/roles';
import { Search } from 'lucide-react';

export const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

// Compact search + role/status filters for the user table. Presentation only:
// the values are applied client-side by the parent view.
export default function UserFilters({
  search, onSearchChange,
  role, onRoleChange,
  status, onStatusChange,
}) {
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(ev) => onSearchChange(ev.target.value)}
          placeholder="Search users by name or email"
          aria-label="Search users by display name or email"
          className="h-9 pl-8 text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={role} onValueChange={onRoleChange}>
          <SelectTrigger className="h-9 w-full text-sm sm:w-48" aria-label="Filter users by role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            {ROLE_OPTIONS.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger className="h-9 w-full text-sm sm:w-44" aria-label="Filter users by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}