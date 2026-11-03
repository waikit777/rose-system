import { userDisplayName } from '@/lib/userName';

const clean = (v) => (v && String(v).trim() ? String(v).trim() : '');

// Resolve the Community Leader shown on an Outreach Report.
// Priority: the linked rose_user_profiles.display_name, then the signed-in
// user's own display name (when the report is theirs), then the email username
// (never the full address), then the active assignee list. "Unknown" is only
// returned when the report stores no usable leader id.
export function resolveLeaderName(id, { profiles = [], assignees = [], currentUser } = {}) {
  if (!id) return 'Unknown';
  const profile = profiles.find((p) => p && p.base44_user_id === id);
  const fromProfile = clean(profile && profile.display_name);
  if (fromProfile) return fromProfile;
  if (currentUser && currentUser.id === id) {
    const own = clean(userDisplayName(currentUser));
    if (own) return own;
  }
  const emailUsername = profile && profile.email ? String(profile.email).split('@')[0] : '';
  if (clean(emailUsername)) return clean(emailUsername);
  const assignee = assignees.find((a) => a && a.id === id);
  const fromAssignee = clean(assignee && userDisplayName(assignee));
  if (fromAssignee) return fromAssignee;
  return 'Unknown';
}