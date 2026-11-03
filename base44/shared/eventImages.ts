// Event Picture support, shared by the events API and the AI image function.
//
// An event picture is stored on the event row only as a reference (URL) to an
// image held in ROSE file storage — never image bytes or base64. The same
// validation runs server-side for uploaded and generated covers, so a caller
// cannot attach an arbitrary or unsafe URL to an event.

export const EVENT_IMAGE_FIELDS = [
  'event_image_url',
  'event_image_source',
  'event_image_generated_at',
  'event_image_prompt_summary',
];

export const EVENT_IMAGE_SOURCES = ['upload', 'ai', 'none'];
export const EVENT_IMAGE_SOURCE_LABEL = {
  upload: 'Uploaded',
  ai: 'AI generated',
  none: 'No image',
};

// ROSE file storage hosts (the platform's own storage, where an uploaded or
// generated image is served from).
const STORAGE_HOSTS = ['base44.app', 'media.base44.com', 'static.wixstatic.com'];
const STORAGE_HOST_SUFFIXES = ['.base44.app', '.wixstatic.com'];
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

const isStorageHost = (host) =>
  STORAGE_HOSTS.includes(host) || STORAGE_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));

// A stored event picture must be an https image on ROSE storage.
export function isEventImageUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  if (!isStorageHost(url.hostname.toLowerCase())) return false;
  return IMAGE_EXT.test(url.pathname);
}

export const PROMPT_SUMMARY_MAX = 200;

const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// Category-specific direction for a generic, poster-like cover image. The
// event title and details stay on screen as text — they are never asked to be
// rendered inside the image.
const CATEGORY_DIRECTION = {
  'Health Screening': 'A clean, friendly community health screening event cover image: a welcoming health-check setting with simple medical cues such as a blood-pressure cuff or screening station, calm and reassuring, professional but warm.',
  Vaccination: 'A clean community vaccination event cover image: a reassuring healthcare setting with a simple vaccination station and gentle medical motifs, professional and trustworthy, suitable for a nonprofit event listing.',
  'Health Education': 'A clean, friendly community health education event cover image: a welcoming health-awareness setting with simple awareness motifs such as hearts, leaflets or a presentation board, professional but approachable.',
  'Community Outreach': 'A clean, friendly community outreach event cover image: neighbours gathering in a bright neighbourhood setting, welcoming and inclusive, suitable for a nonprofit event card.',
  'Workshop / Seminar': 'A professional seminar and workshop cover image: an educational environment with a community audience, simple presentation cues, clean modern layout, suitable for an event card.',
  'Family Activity': 'A bright, friendly family community event cover image: warm and welcoming outdoor family activity setting, joyful and wholesome, suitable for a public event card.',
  'Elderly Support': 'A warm, respectful elderly support community event cover image: a calm community care setting with gentle supportive motifs, dignified and reassuring, suitable for a nonprofit event card.',
  "Women's Health": 'A calm, respectful women\u2019s health community event cover image: soft supportive health-awareness setting, gentle abstract figures rather than close-up faces, professional and reassuring.',
  'Youth Activity': 'A bright, energetic youth community activity cover image: cheerful young people in a modern community space, positive and wholesome, suitable for a public event card.',
  Other: 'A clean, friendly community service event cover image: a welcoming neighbourhood or community-centre setting, professional and warm, suitable for a nonprofit event card.',
};

const DEFAULT_DIRECTION = CATEGORY_DIRECTION.Other;

// Builds the internal prompt sent to the image model. District, venue type and
// venue name are supporting context only — they are never required to appear as
// visible text.
export function buildEventImagePrompt(input = {}) {
  const category = EVENT_CATEGORIES_LOOKUP.has(input.event_category) ? input.event_category : '';
  const direction = CATEGORY_DIRECTION[category] || DEFAULT_DIRECTION;
  const theme = clip(input.title, 140);
  const detail = clip(input.description, 400);
  const place = [clip(input.venue_name, 80), clip(input.venue_type, 60), clip(input.district, 60)].filter(Boolean).join(', ');

  const context = [];
  if (theme) context.push(`The event theme (context only, do not render as text): ${theme}.`);
  if (detail) context.push(`Supporting description (context only, do not render as text): ${detail}.`);
  if (place) context.push(`Suggested setting (supporting context only): ${place}.`);

  return [
    direction,
    'Wide landscape banner composition for an event card cover, 16:9, uncluttered modern flat-illustration-with-soft-photographic-lighting style, warm community nonprofit palette, plenty of clean negative space.',
    ...context,
    'Strict requirements: not a poster and no long headline. No lettering, no words, no logos, no watermark, no signage text. No distorted or garbled text anywhere. No photorealistic close-up faces unless a person is essential — prefer simple, diverse abstract or distant figures. Nothing unsafe, medical-graphic, or inappropriate. Safe for public and nonprofit use, friendly, professional, community-oriented, and suitable as a generic event cover image.',
  ].join(' ');
}

// Short internal record of what the image was generated from — never the full
// prompt, and never anything a participant could be identified by.
export function eventImagePromptSummary(input = {}) {
  const parts = [];
  if (EVENT_CATEGORIES_LOOKUP.has(input.event_category)) parts.push(input.event_category);
  const place = [clip(input.venue_type, 60), clip(input.district, 60)].filter(Boolean).join(', ');
  if (place) parts.push(place);
  const summary = parts.join(' \u00b7 ') || 'Community event';
  return summary.slice(0, PROMPT_SUMMARY_MAX);
}

const STORE_CATEGORIES = [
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
const EVENT_CATEGORIES_LOOKUP = new Set(STORE_CATEGORIES);

// Validates and normalizes the image columns of an event create/update payload.
// `raw` is the body the client sent, used to recognise an explicit null (remove
// the picture). Mutates `data` in place and returns an error message or null.
export function normalizeEventImageFields(data, raw = {}) {
  const touched = EVENT_IMAGE_FIELDS.some((key) => raw[key] !== undefined || data[key] !== undefined);
  if (!touched) return null;

  const urlRaw = raw.event_image_url !== undefined ? raw.event_image_url : data.event_image_url;
  const url = typeof urlRaw === 'string' ? urlRaw.trim() : '';

  if (!url) {
    data.event_image_url = null;
    data.event_image_source = 'none';
    data.event_image_generated_at = null;
    data.event_image_prompt_summary = null;
    return null;
  }

  if (!isEventImageUrl(url)) {
    return 'Invalid event image — upload a JPEG, PNG or WebP image';
  }

  const sourceRaw = raw.event_image_source !== undefined ? raw.event_image_source : data.event_image_source;
  const source = sourceRaw === 'ai' ? 'ai' : 'upload';
  data.event_image_url = url;
  data.event_image_source = source;

  if (source === 'ai') {
    const generatedRaw = raw.event_image_generated_at !== undefined ? raw.event_image_generated_at : data.event_image_generated_at;
    const generated = typeof generatedRaw === 'string' && !Number.isNaN(Date.parse(generatedRaw))
      ? new Date(generatedRaw).toISOString()
      : new Date().toISOString();
    data.event_image_generated_at = generated;
    const summaryRaw = raw.event_image_prompt_summary !== undefined ? raw.event_image_prompt_summary : data.event_image_prompt_summary;
    const summary = typeof summaryRaw === 'string' ? summaryRaw.trim().slice(0, PROMPT_SUMMARY_MAX) : '';
    data.event_image_prompt_summary = summary || null;
  } else {
    data.event_image_generated_at = null;
    data.event_image_prompt_summary = null;
  }

  return null;
}