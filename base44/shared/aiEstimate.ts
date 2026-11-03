// Server-side helpers for the AI historical attendance estimate.
//
// Only event-level, non-sensitive data leaves the server: event title, category,
// district, venue type, venue name, capacity and the recorded actual attendance
// (total arrivals). Participant names, registrations, reporter identities,
// emails, account ids and authentication data are never included.
//
// Similar historical events are chosen here, deterministically, from events that
// already have a recorded attendance outcome. The AI never selects its own
// evidence and never sees an event without an outcome.

// Metadata the target event must carry before an estimate is worth generating.
export const REQUIRED_TARGET_FIELDS = ['title', 'event_category', 'district', 'venue_type', 'capacity'];

const FIELD_LABELS = {
  title: 'Event Title',
  event_category: 'Event Category',
  district: 'District',
  venue_type: 'Venue Type',
  capacity: 'Capacity',
};

// Weights follow the agreed importance order: category first, then title
// similarity, district, venue type, and capacity. Venue name is context only —
// exact venue names differ between sites, so it is never scored.
const WEIGHTS = { category: 0.4, title: 0.25, district: 0.15, venue_type: 0.1, capacity: 0.1 };

const knowable = (v) => v !== null && v !== undefined && String(v).trim() !== '';
const norm = (v) => String(v ?? '').trim().toLowerCase();

export function missingEventFields(event) {
  return REQUIRED_TARGET_FIELDS.filter((field) => !knowable(event?.[field])).map((field) => FIELD_LABELS[field]);
}

const isUsableHistory = (event) => REQUIRED_TARGET_FIELDS.every((field) => knowable(event?.[field]));

const STOPWORDS = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'for', 'to', 'in', 'on', 'at', 'with', 'from', 'by', 'is', 'are']);

function tokens(title) {
  return String(title ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ')
    .split(' ')
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

// Jaccard overlap of the distinctive words, so "heart and blood vessels health
// education" and "heart health education" score higher than an unrelated title
// without ever requiring an exact title match.
function titleSimilarity(a, b) {
  const setA = new Set(tokens(a));
  const setB = new Set(tokens(b));
  if (!setA.size || !setB.size) return 0;
  let shared = 0;
  for (const t of setA) if (setB.has(t)) shared += 1;
  return shared / (setA.size + setB.size - shared);
}

function capacitySimilarity(a, b) {
  const ca = Number(a);
  const cb = Number(b);
  if (!Number.isFinite(ca) || !Number.isFinite(cb) || ca <= 0 || cb <= 0) return 0;
  return 1 - Math.abs(ca - cb) / Math.max(ca, cb);
}

export function scoreSimilarity(target, candidate) {
  const category = norm(target.event_category) === norm(candidate.event_category) ? 1 : 0;
  const district = norm(target.district) === norm(candidate.district) ? 1 : 0;
  const venueType = norm(target.venue_type) === norm(candidate.venue_type) ? 1 : 0;
  const score =
    WEIGHTS.category * category +
    WEIGHTS.title * titleSimilarity(target.title, candidate.title) +
    WEIGHTS.district * district +
    WEIGHTS.venue_type * venueType +
    WEIGHTS.capacity * capacitySimilarity(target.capacity, candidate.capacity);
  return Math.round(score * 100) / 100;
}

// Actual attendance per event, taken from the attendance outcome table. When an
// event has several outcomes the most recent recorded one wins. Events without a
// usable total arrivals value are never treated as evidence.
export function actualAttendanceByEvent(outcomes) {
  const byEvent = new Map();
  const ranked = [...(outcomes || [])].sort((a, b) =>
    String(b.recorded_date || b.created_at || '').localeCompare(String(a.recorded_date || a.created_at || ''))
  );
  for (const o of ranked) {
    if (!o?.event_id) continue;
    if (o.total_arrivals === null || o.total_arrivals === undefined || o.total_arrivals === '') continue;
    if (byEvent.has(o.event_id)) continue;
    byEvent.set(o.event_id, Number(o.total_arrivals));
  }
  return byEvent;
}

// Historical candidates: a different event, with usable metadata, that already
// has a recorded attendance outcome.
export function buildHistoricalCandidates(target, events, outcomes) {
  const actual = actualAttendanceByEvent(outcomes);
  return (events || [])
    .filter((e) => e?.id && e.id !== target.id)
    .filter((e) => actual.has(e.id))
    .filter(isUsableHistory)
    .map((e) => ({ ...e, actual_attendance: actual.get(e.id) }));
}

// Ranks the comparable history for one target event.
//
// Category is a hard requirement: an event from a different programme cannot
// evidence another one, so when no historical event shares the target's category
// there is no suitable evidence and the caller reports insufficient history.
// Everything else (title words, district, venue type, capacity) ranks the
// same-category candidates; up to `limit` are kept.
export function rankSimilarEvents(target, candidates, limit = 5) {
  const sameCategory = (candidates || []).filter(
    (c) => norm(c.event_category) === norm(target.event_category)
  );
  return sameCategory
    .map((c) => ({
      event_id: c.id,
      title: c.title,
      event_category: c.event_category,
      district: c.district,
      venue_type: c.venue_type,
      venue_name: c.venue_name || null,
      capacity: c.capacity ?? null,
      actual_attendance: c.actual_attendance,
      event_date: c.event_date || null,
      similarity_score: scoreSimilarity(target, c),
    }))
    .sort((a, b) => b.similarity_score - a.similarity_score || String(b.event_date || '').localeCompare(String(a.event_date || '')))
    .slice(0, limit);
}

const line = (label, value) => (knowable(value) ? `${label}: ${value}` : null);

function eventBlock(event, actual) {
  return [
    line('Title', event.title),
    line('Category', event.event_category),
    line('District', event.district),
    line('Venue Type', event.venue_type),
    line('Venue Name', event.venue_name),
    line('Capacity', event.capacity),
    actual === undefined ? null : line('Actual Attendance', actual),
  ].filter(Boolean).join('\n');
}

const SYSTEM_PROMPT = [
  'You are an attendance forecasting assistant for an NGO community outreach programme in Hong Kong.',
  'Estimate how many people will attend the target event, using the supplied historical events as the main evidence.',
  'Weigh event category first, then title similarity, district, venue type and capacity similarity. Venue name is context only.',
  'Base the estimate on the historical actual attendance figures. Do not estimate above an obviously unreasonable level without explaining why.',
  'Attendance may legitimately exceed service capacity when history supports it.',
  'If the historical evidence is limited, say so in the reasoning summary and lower the confidence accordingly. Never claim certainty.',
  'Reply with a single JSON object and nothing else.',
].join(' ');

export function buildEstimateMessages(target, similarEvents) {
  const history = similarEvents
    .map((e, i) => `Event ${i + 1}:\n${eventBlock(e, e.actual_attendance)}`)
    .join('\n\n');
  const user = [
    'Target event:',
    eventBlock(target),
    '',
    `Historical events (${similarEvents.length} comparable event${similarEvents.length === 1 ? '' : 's'} with recorded attendance):`,
    history,
    '',
    'Return JSON with exactly these keys:',
    '{"low_estimate": integer, "base_estimate": integer, "high_estimate": integer, "confidence": "Low" | "Medium" | "High", "reasoning_summary": string, "similar_events_used": array of event titles}',
    'Rules: all three estimates must be whole numbers >= 0 and low_estimate <= base_estimate <= high_estimate.',
    'reasoning_summary must be a short, plain explanation of how the historical attendance figures and the similarities produced these values.',
  ].join('\n');
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: user },
  ];
}

const CONFIDENCE_LEVELS = ['Low', 'Medium', 'High'];

// Strict output validation: integers only, non-negative, ordered, with usable
// confidence, reasoning and similar_events_used. Anything else is rejected so no
// partial or nonsensical estimate is ever stored.
function toInteger(value) {
  if (typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

function extractJsonObject(text) {
  if (typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return text.slice(start, end + 1);
}

export function parseAiResponse(raw) {
  const json = extractJsonObject(raw);
  if (!json) return { ok: false, reason: 'no_json' };
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
  const low = toInteger(data.low_estimate);
  const base = toInteger(data.base_estimate);
  const high = toInteger(data.high_estimate);
  if (low === null || base === null || high === null) return { ok: false, reason: 'non_integer_estimate' };
  if (low < 0 || base < 0 || high < 0) return { ok: false, reason: 'negative_estimate' };
  if (!(low <= base && base <= high)) return { ok: false, reason: 'unordered_estimate' };
  if (high > 100000) return { ok: false, reason: 'implausible_estimate' };
  const confidenceRaw = String(data.confidence ?? '').trim();
  const confidence = CONFIDENCE_LEVELS.find((c) => c.toLowerCase() === confidenceRaw.toLowerCase()) || 'Low';
  if (!Array.isArray(data.similar_events_used)) return { ok: false, reason: 'missing_similar_events' };
  const reasoning = typeof data.reasoning_summary === 'string' ? data.reasoning_summary.trim() : '';
  if (!reasoning) return { ok: false, reason: 'missing_reasoning' };
  return {
    ok: true,
    value: {
      low_estimate: low,
      base_estimate: base,
      high_estimate: high,
      confidence,
      reasoning_summary: reasoning.slice(0, 1500),
    },
  };
}