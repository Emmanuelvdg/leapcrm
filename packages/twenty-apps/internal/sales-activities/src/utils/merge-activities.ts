import { type ActivityRecord } from 'src/utils/activity-record';

// Same order as the server's `occurredAt DescNullsLast`, so the merged list
// keeps exactly the rows each truncated source query would rank first.
const sortTime = (activity: ActivityRecord): number => {
  const time = new Date(activity.occurredAt ?? '').getTime();

  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
};

// A company's list combines activities on the company with those on its
// people; an activity can show up in more than one source list.
export const mergeActivities = (
  activityLists: ActivityRecord[][],
  limit: number,
): ActivityRecord[] => {
  const activitiesById = new Map<string, ActivityRecord>();

  for (const activities of activityLists) {
    for (const activity of activities) {
      activitiesById.set(activity.id, activity);
    }
  }

  return [...activitiesById.values()]
    .sort(
      (left, right) =>
        sortTime(right) - sortTime(left) || left.id.localeCompare(right.id),
    )
    .slice(0, limit);
};

export const chunkIds = (ids: string[], size: number): string[][] => {
  const chunks: string[][] = [];

  for (let index = 0; index < ids.length; index += size) {
    chunks.push(ids.slice(index, index + size));
  }

  return chunks;
};
