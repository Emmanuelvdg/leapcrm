export const LEAD_STATUS = {
  NEW: 'NEW',
  CONTACTED: 'CONTACTED',
  QUALIFIED: 'QUALIFIED',
  NURTURE: 'NURTURE',
  UNQUALIFIED: 'UNQUALIFIED',
  CONVERTED: 'CONVERTED',
} as const;

export type LeadStatus = (typeof LEAD_STATUS)[keyof typeof LEAD_STATUS];

export const OPEN_LEAD_STATUSES: LeadStatus[] = [
  LEAD_STATUS.NEW,
  LEAD_STATUS.CONTACTED,
  LEAD_STATUS.QUALIFIED,
  LEAD_STATUS.NURTURE,
];

// People created by email or calendar sync are correspondents, not leads, so
// they do not get a status on creation.
export const NON_LEAD_CREATION_SOURCES = ['EMAIL', 'CALENDAR'];
