// Shared form UX helpers: user-facing error wording and first-error focus.

const STATUS_MESSAGES = {
  400: 'Some details could not be accepted. Please check the form and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'This record no longer exists. Refresh the page and try again.',
  409: 'This record already exists.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'Something went wrong on our side. Please try again.',
  503: 'The service is temporarily unavailable. Please try again shortly.',
};

const PATTERNS = [
  [/duplicate key|already exists|unique constraint/i, 'This record already exists.'],
  [/violates foreign key|foreign key constraint/i, 'A linked record is missing or still in use. Refresh the page and try again.'],
  [/row-level security|permission denied|forbidden/i, 'You do not have permission to perform this action.'],
  [/failed to fetch|network|timeout|timed out/i, 'We could not reach the server. Check your connection and try again.'],
  [/invalid input syntax|value too long|out of range|numeric field overflow|violates check constraint/i, 'One of the values is not valid. Please check the form and try again.'],
  [/null value in column/i, 'Some required information is missing. Please check the form and try again.'],
];

function rawMessage(err) {
  const data = err?.response?.data;
  if (typeof data === 'string') return data;
  if (data && typeof data.error === 'string') return data.error;
  if (data && typeof data.message === 'string') return data.message;
  return typeof err?.message === 'string' ? err.message : '';
}

// User-facing wording for a failed request. Never surfaces stack traces,
// database details, Supabase internals or raw API payloads.
export function friendlyError(err, fallback = 'Something went wrong. Please try again.') {
  const status = err?.response?.status ?? err?.status;
  const message = rawMessage(err);
  for (const [pattern, text] of PATTERNS) {
    if (pattern.test(message)) return text;
  }
  // A short plain message from our own backend is already user-facing; anything
  // that looks technical is replaced by the status wording or the fallback.
  const looksTechnical = /[{}\[\]]|stack|select\s|insert\s|update\s|supabase|postgres|sql|service.role/i.test(message);
  if (message && message.length <= 140 && !looksTechnical) return message;
  if (status && STATUS_MESSAGES[status]) return STATUS_MESSAGES[status];
  return fallback;
}

// Scroll to and focus the first invalid field, in the order the fields appear.
export function focusFirstError(errors, order = []) {
  const key = order.find((k) => errors && errors[k]);
  if (!key || typeof document === 'undefined') return;
  const wrapper = document.querySelector(`[data-field="${key}"]`);
  if (!wrapper) return;
  wrapper.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const target = wrapper.querySelector('input, textarea, select, [role="combobox"], button');
  if (target) target.focus({ preventScroll: true });
}

// Numbers typed into optional fields: blank is allowed, anything else must be a
// non-negative number.
export function numberError(value, label) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return `${label} must be 0 or more.`;
  return null;
}