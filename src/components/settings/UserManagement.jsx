import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/use-toast';
import { queryClientInstance } from '@/lib/query-client';
import { roleLabel } from '@/lib/roles';
import { Loader2, ShieldCheck, FilterX } from 'lucide-react';
import UserFilters from '@/components/settings/UserFilters';
import UserTable from '@/components/settings/UserTable';
import UserPagination from '@/components/settings/UserPagination';
import ErrorState from '@/components/ErrorState';
import { filterUsers, USERS_PER_PAGE } from '@/lib/userFilters';
import { friendlyError } from '@/lib/formErrors';
import { isPermissionError } from '@/lib/loadErrors';

// Admin-only user management. Lists active ROSE profiles and lets an admin
// change another user's authoritative Base44 role (with confirmation). The
// server re-checks admin rights on every call; the frontend role selection is
// never trusted on its own.
export default function UserManagement() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(null); // { user, newRole }
  const [applying, setApplying] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke('manageUsers', { action: 'list' });
      setUsers(res?.data?.users || []);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // The signed-in user's own role always comes from the authenticated session,
  // never from the non-authoritative profile snapshot.
  const roleOf = (u) => (u.base44_user_id === user?.id ? user?.role : (u.role_snapshot || u.role));

  // Search / filters / paging are applied to the loaded profile set (the list
  // endpoint takes no query parameters). Any filter change returns to page 1.
  useEffect(() => { setPage(1); }, [search, roleFilter, statusFilter]);

  const filtered = filterUsers(users, { search, role: roleFilter, status: statusFilter, roleOf });
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / USERS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * USERS_PER_PAGE;
  const pageUsers = filtered.slice(start, start + USERS_PER_PAGE);
  const from = total === 0 ? 0 : start + 1;
  const to = Math.min(start + USERS_PER_PAGE, total);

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
      toast({ variant: 'destructive', title: 'Role change failed', description: friendlyError(e, 'The role could not be changed. Please try again.') });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-3">
      {loading ? (
        <div className="space-y-2" role="status" aria-busy="true">
          <span className="sr-only">Loading users</span>
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg border bg-white" aria-hidden="true" />)}
        </div>
      ) : error ? (
        <ErrorState
          bare
          permission={isPermissionError(error)}
          title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the users."}
          description={isPermissionError(error) ? 'User management is limited to administrators.' : 'Please check your connection and try again.'}
          onRetry={load}
        />
      ) : users.length === 0 ? (
        <p className="text-muted-foreground">No active ROSE users found.</p>
      ) : (
        <div className="space-y-3">
          <UserFilters
            search={search}
            onSearchChange={setSearch}
            role={roleFilter}
            onRoleChange={setRoleFilter}
            status={statusFilter}
            onStatusChange={setStatusFilter}
          />
          {total === 0 ? (
            <div className="rounded-lg border border-dashed px-4 py-8 text-center">
              <p className="text-sm font-medium">No users found matching the current filters.</p>
              <p className="mt-1 text-sm text-muted-foreground">Try a different search term, role or status.</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => { setSearch(''); setRoleFilter('all'); setStatusFilter('all'); }}
              >
                <FilterX className="mr-2 h-4 w-4" aria-hidden="true" />Clear Filters
              </Button>
            </div>
          ) : (
            <>
              <UserTable
                users={pageUsers}
                roleOf={roleOf}
                currentUserId={user?.id}
                onChangeRole={confirmChange}
              />
              <UserPagination
                total={total}
                from={from}
                to={to}
                page={currentPage}
                pageCount={pageCount}
                onPrev={() => setPage(currentPage - 1)}
                onNext={() => setPage(currentPage + 1)}
              />
            </>
          )}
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