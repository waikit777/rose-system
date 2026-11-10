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
import { queryClientInstance } from '@/lib/query-client';
import { ROLE_OPTIONS, roleLabel } from '@/lib/roles';
import { Loader2, ShieldCheck } from 'lucide-react';

// Admin-only user management. Lists active ROSE profiles and lets an admin
// change another user's authoritative Base44 role (with confirmation). The
// server re-checks admin rights on every call; the frontend role selection is
// never trusted on its own.
export default function UserManagement() {
  const { user, refreshUser } = useAuth();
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

  // The signed-in user's own role always comes from the authenticated session,
  // never from the non-authoritative profile snapshot.
  const roleOf = (u) => (u.base44_user_id === user?.id ? user?.role : (u.role_snapshot || u.role));

  const confirmChange = (u, newRole) => {
    if (newRole === roleOf(u)) return;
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
      const isSelf = pending.user.base44_user_id === user?.id;
      toast({ title: 'Role updated', description: `${who} is now ${roleLabel(pending.newRole)}.` });
      setPending(null);
      if (isSelf) {
        // Re-read the authoritative role so the sidebar and Settings update
        // immediately, and drop any data fetched under the previous role.
        await refreshUser();
        queryClientInstance.invalidateQueries();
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
                const currentRole = roleOf(u);
                const isSelf = u.base44_user_id === user?.id;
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
                      <Select value={currentRole} onValueChange={(v) => confirmChange(u, v)}>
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
      )}

      <AlertDialog open={!!pending} onOpenChange={(open) => { if (!open && !applying) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change this user's role?</AlertDialogTitle>
            <AlertDialogDescription>
              Change {pending?.user?.display_name || pending?.user?.email || 'this user'}'s role from{' '}
              <strong>{roleLabel(roleOf(pending?.user || {}))}</strong> to{' '}
              <strong>{roleLabel(pending?.newRole)}</strong>? This updates their Base44 role and access across ROSE.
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