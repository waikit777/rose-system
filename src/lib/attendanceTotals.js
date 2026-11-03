// Client-side mirror of the attendance rules, used for immediate feedback in
// the Attendance entry form. The server recalculates and re-validates every
// figure, so these checks never decide what is stored.

// Total arrivals = total checked in (QR + manual) + walk-ins.
export const totalArrivalsFrom = (checkedIn, walkIns) => (Number(checkedIn) || 0) + (Number(walkIns) || 0);

// Total arrivals is calculated once arrival data exists for the event: someone
// has been checked in, or the event has individual walk-in records.
export const isDerivedTotal = (checkedIn, hasIndividualWalkIns = false) =>
  (Number(checkedIn) || 0) > 0 || !!hasIndividualWalkIns;

const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

function countProblem(value, label) {
  const n = num(value);
  if (n === null) return null;
  if (!Number.isInteger(n)) return `${label} must be a whole number`;
  if (n < 0) return `${label} cannot be negative`;
  return null;
}

// values: the raw form strings. total: the effective total arrivals (calculated
// or manually entered), or null when it is unknown.
export function validateOutcome({ walk_ins, people_served, unmet_demand, total }) {
  const errors = {};
  const walkError = countProblem(walk_ins, 'Walk-ins');
  if (walkError) errors.walk_ins = walkError;
  const servedError = countProblem(people_served, 'People served');
  if (servedError) errors.people_served = servedError;
  const notServedError = countProblem(unmet_demand, 'Not served');
  if (notServedError) errors.unmet_demand = notServedError;

  const t = num(total);
  if (t === null) return errors;

  const walk = num(walk_ins);
  const served = num(people_served);
  const notServed = num(unmet_demand);
  if (!errors.walk_ins && walk !== null && walk > t) errors.walk_ins = 'Walk-ins cannot exceed total arrivals';
  if (!errors.people_served && served !== null && served > t) errors.people_served = 'People served cannot exceed total arrivals';
  if (!errors.unmet_demand && notServed !== null && notServed > t) errors.unmet_demand = 'Not served cannot exceed total arrivals';

  const hasServed = served !== null && !errors.people_served;
  const hasNotServed = notServed !== null && !errors.unmet_demand;
  if (hasServed !== hasNotServed) {
    const message = 'Enter both served and not served so they add up to total arrivals';
    if (hasServed) errors.unmet_demand = message;
    else errors.people_served = message;
  } else if (hasServed && hasNotServed && served + notServed !== t) {
    errors.people_served = 'Served and not served must add up to total arrivals';
  }
  return errors;
}