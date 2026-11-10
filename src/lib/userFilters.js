// Search / filter helper for the admin user-management table.
// The list endpoint returns the active profile set with no query parameters,
// so filtering runs over that already-loaded set — the role and status
// comparisons use exactly the same values the table displays.
export const USERS_PER_PAGE = 20;

export function filterUsers(users, { search, role, status, roleOf }) {
  const q = (search || '').trim().toLowerCase();
  return users.filter((u) => {
    if (q) {
      const name = String(u.display_name || '').toLowerCase();
      const email = String(u.email || '').toLowerCase();
      if (!name.includes(q) && !email.includes(q)) return false;
    }
    if (role !== 'all' && roleOf(u) !== role) return false;
    if (status !== 'all' && String(u.status || '').toLowerCase() !== status) return false;
    return true;
  });
}