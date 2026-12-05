import { type CSSProperties, useCallback, useEffect, useState } from 'react';
import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  openSidePanelPage,
  SidePanelPages,
  useRecordId,
  useUserId,
} from 'twenty-sdk/front-component';

import {
  ACTIVITY_LIST_LIMIT,
  SALES_ACTIVITY_OBJECT_NAME_SINGULAR,
} from 'src/constants/activity-settings';
import { logActivity } from 'src/front-components/utils/log-activity';
import {
  type ActivityRecord,
  type ActivityTargetKind,
  formatPersonName,
} from 'src/utils/activity-record';
import { fetchActivitiesForRecord } from 'src/utils/activity-records';
import {
  findOptionLabel,
  formatDuration,
} from 'src/utils/activity-select-options';
import {
  computeWeekRange,
  countActivitiesThisWeek,
} from 'src/utils/activity-week-range';
import {
  type ActivitySelectOptions,
  fetchActivitySelectOptions,
} from 'src/utils/fetch-activity-select-options';

// Theme tokens are inlined as CSS-variable values: the SDK mocks the UI package
// during manifest extraction, so importing them at module level would be undefined.
const theme = {
  spacing1: 'var(--t-spacing-1)',
  spacing2: 'var(--t-spacing-2)',
  spacing3: 'var(--t-spacing-3)',
  spacing4: 'var(--t-spacing-4)',
  bgPrimary: 'var(--t-background-primary)',
  bgSecondary: 'var(--t-background-secondary)',
  borderLight: 'var(--t-border-color-light)',
  borderMedium: 'var(--t-border-color-medium)',
  fontPrimary: 'var(--t-font-color-primary)',
  fontSecondary: 'var(--t-font-color-secondary)',
  fontTertiary: 'var(--t-font-color-tertiary)',
  fontFamily: 'var(--t-font-family)',
  sizeXs: 'var(--t-font-size-xs)',
  sizeSm: 'var(--t-font-size-sm)',
  sizeMd: 'var(--t-font-size-md)',
  weightMedium: 'var(--t-font-weight-medium)',
  weightSemiBold: 'var(--t-font-weight-semi-bold)',
  radius: 'var(--t-border-radius-sm)',
  blue: 'var(--t-color-blue)',
  red: 'var(--t-color-red)',
};

const styles: Record<string, CSSProperties> = {
  container: {
    background: theme.bgPrimary,
    boxSizing: 'border-box',
    color: theme.fontPrimary,
    display: 'flex',
    flexDirection: 'column',
    fontFamily: theme.fontFamily,
    fontSize: theme.sizeSm,
    gap: theme.spacing3,
    height: '100%',
    overflowY: 'auto',
    padding: theme.spacing4,
    width: '100%',
  },
  header: {
    alignItems: 'center',
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing2,
    justifyContent: 'space-between',
  },
  summary: { color: theme.fontSecondary, margin: 0 },
  actions: { display: 'flex', gap: theme.spacing2 },
  primaryButton: {
    background: theme.blue,
    border: 'none',
    borderRadius: theme.radius,
    color: 'white',
    cursor: 'pointer',
    font: 'inherit',
    fontWeight: theme.weightMedium,
    padding: `${theme.spacing1} ${theme.spacing3}`,
  },
  secondaryButton: {
    background: theme.bgPrimary,
    border: `1px solid ${theme.borderMedium}`,
    borderRadius: theme.radius,
    color: theme.fontSecondary,
    cursor: 'pointer',
    font: 'inherit',
    padding: `${theme.spacing1} ${theme.spacing3}`,
  },
  helper: { color: theme.fontTertiary, margin: 0 },
  error: { color: theme.red, margin: 0 },
  list: {
    display: 'flex',
    flexDirection: 'column',
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  row: {
    background: 'none',
    border: 'none',
    borderBottom: `1px solid ${theme.borderLight}`,
    color: 'inherit',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    font: 'inherit',
    gap: theme.spacing1,
    padding: `${theme.spacing2} 0`,
    textAlign: 'left',
    width: '100%',
  },
  rowTitle: {
    alignItems: 'baseline',
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing2,
  },
  typeChip: {
    background: theme.bgSecondary,
    borderRadius: theme.radius,
    fontSize: theme.sizeXs,
    fontWeight: theme.weightMedium,
    padding: `0 ${theme.spacing1}`,
  },
  subject: { fontWeight: theme.weightSemiBold },
  meta: { color: theme.fontTertiary, fontSize: theme.sizeXs },
  notes: {
    color: theme.fontSecondary,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
};

type ActivityListData = {
  activities: ActivityRecord[];
  options: ActivitySelectOptions;
};

type ActivityListProps = {
  targetKind: ActivityTargetKind;
};

const EMPTY_OPTIONS: ActivitySelectOptions = { types: [], outcomes: [] };

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

// Labels are a nicety: the list still renders if metadata cannot be read.
const loadOptions = () =>
  fetchActivitySelectOptions().catch(() => EMPTY_OPTIONS);

const formatOccurredAt = (activity: ActivityRecord): string => {
  const value = activity.occurredAt ?? activity.createdAt;

  if (value === null || value === '') {
    return '';
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
};

const openActivity = (activityId: string) =>
  openSidePanelPage({
    page: SidePanelPages.ViewRecord,
    objectNameSingular: SALES_ACTIVITY_OBJECT_NAME_SINGULAR,
    recordId: activityId,
  });

export const ActivityList = ({ targetKind }: ActivityListProps) => {
  const recordId = useRecordId();
  const userId = useUserId();
  const [data, setData] = useState<ActivityListData | undefined>(undefined);
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | undefined>(
    undefined,
  );
  const [isLogging, setIsLogging] = useState(false);

  const load = useCallback(
    async (isCancelled: () => boolean) => {
      if (recordId === null) {
        return;
      }

      try {
        const [activities, options] = await Promise.all([
          fetchActivitiesForRecord(new CoreApiClient(), targetKind, recordId),
          loadOptions(),
        ]);

        if (!isCancelled()) {
          setData({ activities, options });
          setLoadErrorMessage(undefined);
        }
      } catch (error) {
        if (!isCancelled()) {
          setLoadErrorMessage(
            errorText(error, 'Could not load the activities.'),
          );
        }
      }
    },
    [recordId, targetKind],
  );

  useEffect(() => {
    let isCancelled = false;

    void load(() => isCancelled);

    return () => {
      isCancelled = true;
    };
  }, [load]);

  if (recordId === null) {
    return (
      <div style={styles.container}>
        <p style={styles.helper}>Open a record to see its activities.</p>
      </div>
    );
  }

  const handleLogActivity = async () => {
    setIsLogging(true);

    const activityId = await logActivity({ targetKind, recordId, userId });

    setIsLogging(false);

    if (activityId !== null) {
      await load(() => false);
    }
  };

  const weekRange = computeWeekRange(new Date());
  const activities = data?.activities ?? [];
  const thisWeek = countActivitiesThisWeek(
    activities.map((activity) => activity.occurredAt),
    weekRange,
    ACTIVITY_LIST_LIMIT,
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <p style={styles.summary}>
          {data === undefined
            ? 'Loading…'
            : `${activities.length} recent, ${thisWeek.count}${thisWeek.mayHaveMore ? '+' : ''} this week`}
        </p>
        <div style={styles.actions}>
          <button
            type="button"
            style={styles.secondaryButton}
            onClick={() => void load(() => false)}
          >
            Refresh
          </button>
          <button
            type="button"
            style={styles.primaryButton}
            disabled={isLogging}
            onClick={() => void handleLogActivity()}
          >
            {isLogging ? 'Logging…' : 'Log activity'}
          </button>
        </div>
      </div>

      {loadErrorMessage !== undefined && (
        <p style={styles.error}>{loadErrorMessage}</p>
      )}

      {data !== undefined && activities.length === 0 && (
        <p style={styles.helper}>
          {targetKind === 'company'
            ? 'No activities on this company or its people yet.'
            : 'No activities logged yet.'}
        </p>
      )}

      {activities.length > 0 && data !== undefined && (
        <ul style={styles.list}>
          {activities.map((activity) => {
            const typeLabel = findOptionLabel(
              activity.activityType,
              data.options.types,
            );
            const outcomeLabel = findOptionLabel(
              activity.outcome,
              data.options.outcomes,
            );
            const ownerName = formatPersonName(activity.owner?.name ?? null);
            const viaPersonName =
              targetKind === 'company' && activity.targetPersonId !== null
                ? formatPersonName(activity.targetPerson?.name ?? null)
                : '';
            const meta = [
              formatOccurredAt(activity),
              outcomeLabel,
              formatDuration(activity.durationMinutes),
              ownerName !== '' ? `by ${ownerName}` : null,
              viaPersonName !== '' ? `with ${viaPersonName}` : null,
            ].filter(
              (part): part is string => typeof part === 'string' && part !== '',
            );

            return (
              <li key={activity.id}>
                <button
                  type="button"
                  style={styles.row}
                  onClick={() => void openActivity(activity.id)}
                >
                  <span style={styles.rowTitle}>
                    {typeLabel !== null && (
                      <span style={styles.typeChip}>{typeLabel}</span>
                    )}
                    <span style={styles.subject}>
                      {activity.name !== null && activity.name !== ''
                        ? activity.name
                        : 'Untitled activity'}
                    </span>
                  </span>
                  <span style={styles.meta}>{meta.join(' · ')}</span>
                  {activity.notes !== null && activity.notes !== '' && (
                    <span style={styles.notes}>{activity.notes}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
