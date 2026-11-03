// Fixed, standardized Event Category values.
// Stored values must stay identical to the server-side allow-list in the
// supabaseData function and the rose_events_event_category_check constraint,
// so future AI attendance estimation and historical event similarity matching
// can compare like with like. Never allow free text.
export const EVENT_CATEGORIES = [
  'Health Screening',
  'Vaccination',
  'Health Education',
  'Community Outreach',
  'Workshop / Seminar',
  'Family Activity',
  'Elderly Support',
  "Women's Health",
  'Youth Activity',
  'Other',
];

// Events created before the category field existed keep no value until updated.
export const NO_CATEGORY_LABEL = 'Not set';