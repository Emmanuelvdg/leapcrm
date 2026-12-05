import {
  LEAD_STATUS,
  NON_LEAD_CREATION_SOURCES,
} from 'src/constants/lead-status';

export type PersonLeadFields = {
  id?: string | null;
  leadStatus?: string | null;
  leadStatusChangedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  createdBy?: { source?: string | null } | null;
};

export type LeadStatusUpdate = {
  leadStatus?: string;
  leadStatusChangedAt: string;
};

export const computeLeadStatusUpdateOnCreate = ({
  person,
  now,
}: {
  person: PersonLeadFields;
  now: Date;
}): LeadStatusUpdate | null => {
  if (person.leadStatus) {
    return person.leadStatusChangedAt
      ? null
      : { leadStatusChangedAt: now.toISOString() };
  }

  const creationSource = person.createdBy?.source ?? null;

  if (creationSource && NON_LEAD_CREATION_SOURCES.includes(creationSource)) {
    return null;
  }

  return {
    leadStatus: LEAD_STATUS.NEW,
    leadStatusChangedAt: now.toISOString(),
  };
};

export const computeLeadStatusUpdateOnUpdate = ({
  before,
  after,
  now,
}: {
  before: PersonLeadFields | null | undefined;
  after: PersonLeadFields | null | undefined;
  now: Date;
}): LeadStatusUpdate | null => {
  const previousStatus = before?.leadStatus ?? null;
  const nextStatus = after?.leadStatus ?? null;

  if (previousStatus === nextStatus) {
    return null;
  }

  return { leadStatusChangedAt: now.toISOString() };
};
