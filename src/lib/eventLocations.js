// Standardized Event location values: the 18 Hong Kong districts, the approved
// venue types, and the free-text venue name that sits alongside them.
//
// Stored District and Venue Type values must stay identical to the server-side
// allow-lists in the supabaseData function and the rose_events_district_check /
// rose_events_venue_type_check constraints, so future AI attendance estimation
// and historical event similarity matching can compare like with like.
// Never allow free text for District or Venue Type.
export const HK_DISTRICTS = [
  'Central and Western',
  'Eastern',
  'Southern',
  'Wan Chai',
  'Kowloon City',
  'Kwun Tong',
  'Sham Shui Po',
  'Wong Tai Sin',
  'Yau Tsim Mong',
  'Islands',
  'Kwai Tsing',
  'North',
  'Sai Kung',
  'Sha Tin',
  'Tai Po',
  'Tsuen Wan',
  'Tuen Mun',
  'Yuen Long',
];

export const VENUE_TYPES = [
  'Community Centre',
  'Sports Centre',
  'School',
  'Clinic / Health Centre',
  'Shopping Mall',
  'Public Housing Estate',
  'Church / Religious Venue',
  'NGO Centre',
  'Outdoor Public Space',
  'University / College',
  'Other',
];

// Events created before the location fields existed keep no value until updated.
export const NO_LOCATION_LABEL = 'Not set';