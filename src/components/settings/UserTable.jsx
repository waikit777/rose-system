import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROLE_OPTIONS, roleLabel } from '@/lib/roles';

// User-management table. Columns and role-change behaviour are unchanged; it
// only renders the rows it is given (one page at a time).
export default function UserTable({ users, roleOf, currentUserId, onChangeRole }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Display Name</th>
            <th className="py-2 pr-3 font-medium">Email</th>
            <th className="py-2 pr-3 font-medium">Current Role</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            <th className="py-2 font-medium">Change Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const currentRole = roleOf(u);
            const isSelf = u.base44_user_id === currentUserId;
            return (
              <tr key={u.base44_user_id} className="border-b last:border-0">
                <td className="py-2 pr-3 font-medium">
                  {u.display_name || '—'}
                  {isSelf && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                </td>
                <td className="py-2 pr-3 text-muted-foreground">{u.email || '—'}</td>
                <td className="py-2 pr-3"><Badge variant="outline">{roleLabel(currentRole)}</Badge></td>
                <td className="py-2 pr-3"><Badge variant="secondary">{u.status || '—'}</Badge></td>
                <td className="py-2">
                  <Select value={currentRole} onValueChange={(v) => onChangeRole(u, v)}>
                    <SelectTrigger className="h-8 w-44" aria-label={`Change role for ${u.display_name || u.email || 'user'}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_OPTIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}