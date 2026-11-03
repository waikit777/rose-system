import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, ShieldCheck } from 'lucide-react';

const ROLES = [
  { value: 'admin', label: 'Administrator' },
  { value: 'coordinator', label: 'Coordinator' },
  { value: 'community_leader', label: 'Community Leader' },
  { value: 'researcher', label: 'Researcher' },
  { value: 'user', label: 'Resident' },
];
const ROLE_LABEL = Object.fromEntries(ROLES.map((r) => [r.value, r.label]));

// Admin-only user management. Lists active ROSE profiles and lets an admin
// change another user's authoritative Base44 role (with confirmation). The
// server re-checks admin rights on every call; the frontend role selection is
// never trusted on its own.
export default function UserManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(null); // { user, newRole }
  const [applying, setApplying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke('manageUsers', { action: 'list' });
      setUsers(res?.data?.users || []);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Could not load users', description: e?.message });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const confirmChange = (u, newRole) => {
    const current = u.role_snapshot || u.role;
    if (newRole === current) return;
    setPending({ user: u, newRole });
  };

  const applyChange = async () => {
    if (!pending) return;
    setApplying(true);
    try {
      const res = await base44.functions.invoke('manageUsers', {
        action: 'updateRole',
        target_user_id: pending.user.base44_user_id,
        new_role: pending.newRole,
      });
      if (res?.data?.error) throw new Error(res.data.error);
      setUsers((prev) => prev.map((u) =>
        u.base44_user_id === pending.user.base44_user_id
          ? { ...u, role_snapshot: pending.newRole }
          : u
      ));
      const who = pending.user.display_name || pending.user.email || 'User';
      toast({ title: 'Role updated', description: `${who} is now ${ROLE_LABEL[pending.newRole]}.` });
      const isSelf = pending.user.base44_user_id === user?.id;
      setPending(null);
      if (isSelf) {
        toast({ title: 'Your role changed', description: 'Sign out and back in for your new role to take full effect.' });
      }
    } catch (e) {
      toast({ variant: 'destructive', title: 'Role change failed', description: e?.message });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-3">
      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading users…</div>
      ) : users.length === 0 ? (
        <p className="text-muted-foreground">No active ROSE users found.</p>
      ) : (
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
                const currentRole = u.role_snapshot || u.role;
                const isSelf = u.base44_user_id === user?.id;
                return (
                  <tr key={u.base44_user_id} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">
                      {u.display_name || '—'}
                      {isSelf && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                    </td>
                    <td className="py-2 pr-3 text-muted-foreground">{u.email || '—'}</td>
                    <td className="py-2 pr-3"><Badge variant="outline">{ROLE_LABEL[currentRole] || currentRole || '—'}</Badge></td>
                    <td className="py-2 pr-3"><Badge variant="secondary">{u.status || '—'}</Badge></td>
                    <td className="py-2">
                      <Select value={currentRole} onValueChange={(v) => confirmChange(u, v)}>
                        <SelectTrigger className="h-8 w-44" aria-label={`Change role for ${u.display_name || u.email || 'user'}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((r) => (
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
      )}

      <AlertDialog open={!!pending} onOpenChange={(open) => { if (!open && !applying) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change this user's role?</AlertDialogTitle>
            <AlertDialogDescription>
              Change {pending?.user?.display_name || pending?.user?.email || 'this user'}'s role from{' '}
              <strong>{ROLE_LABEL[pending?.user?.role_snapshot || pending?.user?.role]}</strong> to{' '}
              <strong>{ROLE_LABEL[pending?.newRole]}</strong>? This updates their Base44 role and access across ROSE.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={applying}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={applyChange} disabled={applying}>
              {applying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}