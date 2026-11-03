// Display-name resolution for users and assignees.
// The built-in `full_name` cannot be written from app code (updateMe and the
// app-users endpoint both ignore it), so registration stores the entered name
// in the custom `display_name` field. Prefer display_name, then the built-in
// full_name (populated via Google or the dashboard), then the email as a
// last resort so existing users without a saved name still show something.
export const userDisplayName = (u) =>
  (u && (u.profile_display_name || u.display_name || u.full_name || u.email)) || '';

// The profile photo reference saved on the ROSE profile row — a URL, never image
// bytes. Callers show the generated initial when this is empty.
export const userAvatarUrl = (u) => (u && u.profile_avatar_url) || null;