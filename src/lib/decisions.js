export const DECISION_LABELS = {
  continue_outreach: 'Continue Outreach',
  increase_outreach: 'Increase Outreach',
  reduce_outreach: 'Reduce Outreach',
  pause_outreach: 'Pause Outreach',
  review_later: 'Review Later',
  // legacy values kept so older records still render a label
  expand_capacity: 'Increase Outreach',
  add_session: 'Increase Outreach',
  limit_attendance: 'Reduce Outreach',
  cancel: 'Pause Outreach',
  reschedule: 'Review Later',
};

export const DECISION_TYPES = ['continue_outreach', 'increase_outreach', 'reduce_outreach', 'pause_outreach', 'review_later'];

export const STANDARD_ACTIONS = ['Continue Outreach', 'Increase Outreach', 'Reduce Outreach', 'Pause Outreach', 'Review Later'];

export const DECISION_OPTIONS = [
  { value: 'continue_outreach', label: 'Continue Outreach' },
  { value: 'increase_outreach', label: 'Increase Outreach' },
  { value: 'reduce_outreach', label: 'Reduce Outreach' },
  { value: 'pause_outreach', label: 'Pause Outreach' },
  { value: 'review_later', label: 'Review Later' },
];

export const decisionLabel = (t) => DECISION_LABELS[t] || 'Continue Outreach';