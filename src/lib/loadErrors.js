import { friendlyError } from '@/lib/formErrors';

// Distinguishes a permission refusal from a temporary load failure, so the two
// are never shown with the same wording.
const PERMISSION_PATTERN = /permission|forbidden|not authori[sz]ed|admin only|insufficient privileges/i;

export function isPermissionError(err) {
  const status = err?.response?.status ?? err?.status;
  if (status === 401 || status === 403) return true;
  const text = [err?.response?.data?.error, err?.response?.data?.message, err?.message]
    .filter((v) => typeof v === 'string')
    .join(' ');
  return PERMISSION_PATTERN.test(text);
}

// Wording for a failed list/load request. Never returns raw API or database text.
export function loadErrorMessage(err) {
  if (isPermissionError(err)) return 'You do not have permission to view this information.';
  return friendlyError(err, "We couldn't load this information. Please try again.");
}