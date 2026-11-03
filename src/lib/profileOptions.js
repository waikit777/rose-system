// The self-declared gender options shown on the profile form. The stored value
// is the short code; anything unset or unrecognised displays as "Not specified".
// Gender is optional and is never used for authentication or role permissions.
export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const GENDER_LABEL = Object.fromEntries(GENDER_OPTIONS.map((g) => [g.value, g.label]));

export const genderLabel = (value) => GENDER_LABEL[value] || 'Not specified';