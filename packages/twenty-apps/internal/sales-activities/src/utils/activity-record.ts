export type ActivityTargetKind = 'person' | 'company' | 'opportunity';

type MemberName = { firstName: string | null; lastName: string | null } | null;

export type ActivityRecord = {
  id: string;
  name: string | null;
  activityType: string | null;
  outcome: string | null;
  occurredAt: string | null;
  createdAt: string | null;
  durationMinutes: number | null;
  notes: string | null;
  owner: { id: string; name: MemberName } | null;
  targetPersonId: string | null;
  targetPerson: { id: string; name: MemberName } | null;
  targetCompanyId: string | null;
  targetOpportunityId: string | null;
};

export const TARGET_JOIN_COLUMN_BY_KIND: Record<ActivityTargetKind, string> = {
  person: 'targetPersonId',
  company: 'targetCompanyId',
  opportunity: 'targetOpportunityId',
};

export const formatPersonName = (name: MemberName): string =>
  [name?.firstName, name?.lastName]
    .filter((part) => typeof part === 'string' && part.trim() !== '')
    .join(' ');

export const buildActivitySubject = (targetName: string): string =>
  targetName.trim() === ''
    ? 'New activity'
    : `Activity with ${targetName.trim()}`;
