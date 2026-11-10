// Single source of truth for how the authenticated user's role is written.
// The authoritative role value is the Base44 user's `role`, resolved through
// `base44.auth.me()` in AuthContext. Nothing here reads or caches a role:
// callers always pass the current user's role in, so every screen shows the
// same label for the same session.
export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrator' },
  { value: 'coordinator', label: 'Coordinator' },
  { value: 'community_leader', label: 'Community Leader' },
  { value: 'researcher', label: 'Researcher' },
  { value: 'user', label: 'Resident' },
];

export const ROLE_LABELS = {
  admin: 'Administrator',
  coordinator: 'Coordinator',
  community_leader: 'Community Leader',
  researcher: 'Researcher',
  user: 'Resident',
  resident: 'Resident',
};

// Display label for a role value. Unknown/empty values fall back safely.
export const roleLabel = (role) => ROLE_LABELS[role] || (role ? String(role) : '—');

// Administrators work inside the coordinator-level workspace, but their own
// role label stays "Administrator". This mapping is for navigation and view
// selection only — it never changes the stored Base44 role or any permission.
export const accessRole = (role) => (role === 'admin' ? 'coordinator' : role);