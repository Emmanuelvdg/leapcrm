import { type CSSProperties, useEffect, useState } from 'react';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineFrontComponent } from 'twenty-sdk/define';
import { AppPath, navigate, useRecordId } from 'twenty-sdk/front-component';

import { TEAM_HIERARCHY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { wouldCreateReportingCycle } from 'src/utils/reporting-lines';
import {
  buildTeamTree,
  type TeamTreeEntry,
} from 'src/utils/resolve-team-members';
import {
  fetchAllWorkspaceMembers,
  formatMemberName,
  getTeamMembersIncludingSubTeams,
  type TeamMemberRecord,
  updateReportsTo,
} from 'src/utils/team-records';
import {
  fetchCanEditWorkspaceMembers,
  isPermissionDeniedError,
  WORKSPACE_MEMBERS_PERMISSION_MESSAGE,
} from 'src/utils/workspace-member-permissions';

// Theme tokens are inlined as CSS-variable values: the SDK mocks the UI package
// during manifest extraction, so importing them at module level would be undefined.
const theme = {
  spacing1: 'var(--t-spacing-1)',
  spacing2: 'var(--t-spacing-2)',
  spacing4: 'var(--t-spacing-4)',
  spacing6: 'var(--t-spacing-6)',
  bgPrimary: 'var(--t-background-primary)',
  borderLight: 'var(--t-border-color-light)',
  fontPrimary: 'var(--t-font-color-primary)',
  fontSecondary: 'var(--t-font-color-secondary)',
  fontTertiary: 'var(--t-font-color-tertiary)',
  fontFamily: 'var(--t-font-family)',
  sizeSm: 'var(--t-font-size-sm)',
  sizeMd: 'var(--t-font-size-md)',
  weightSemiBold: 'var(--t-font-weight-semi-bold)',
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
    gap: theme.spacing4,
    height: '100%',
    overflowY: 'auto',
    padding: theme.spacing4,
    width: '100%',
  },
  sectionTitle: {
    fontSize: theme.sizeMd,
    fontWeight: theme.weightSemiBold,
    margin: 0,
  },
  helper: { color: theme.fontTertiary, margin: 0 },
  error: { color: theme.red, margin: 0 },
  treeRow: {
    alignItems: 'baseline',
    display: 'flex',
    gap: theme.spacing2,
    padding: `${theme.spacing1} 0`,
  },
  teamLink: {
    background: 'none',
    border: 'none',
    color: theme.blue,
    cursor: 'pointer',
    font: 'inherit',
    padding: 0,
    textAlign: 'left',
  },
  count: { color: theme.fontTertiary },
  table: { borderCollapse: 'collapse', width: '100%' },
  headerCell: {
    borderBottom: `1px solid ${theme.borderLight}`,
    color: theme.fontSecondary,
    fontWeight: theme.weightSemiBold,
    padding: theme.spacing2,
    textAlign: 'left',
  },
  cell: {
    borderBottom: `1px solid ${theme.borderLight}`,
    padding: theme.spacing2,
  },
  select: {
    background: theme.bgPrimary,
    border: `1px solid ${theme.borderLight}`,
    color: theme.fontPrimary,
    font: 'inherit',
    maxWidth: '100%',
  },
};

type HierarchyData = {
  tree: TeamTreeEntry[];
  members: TeamMemberRecord[];
  allMembers: TeamMemberRecord[];
  // undefined when the permission could not be read; the edit stays offered
  // and the server has the final say.
  canEditReportsTo: boolean | undefined;
};

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

const openTeam = (teamId: string) =>
  navigate(AppPath.RecordShowPage, {
    objectNameSingular: 'salesTeam',
    objectRecordId: teamId,
  });

const TeamHierarchy = () => {
  const teamId = useRecordId();
  const [data, setData] = useState<HierarchyData | undefined>(undefined);
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | undefined>(
    undefined,
  );
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | undefined>(
    undefined,
  );
  const [savingMemberId, setSavingMemberId] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (teamId === null) {
      return;
    }

    let isCancelled = false;
    const client = new CoreApiClient();

    setData(undefined);
    setLoadErrorMessage(undefined);
    setSaveErrorMessage(undefined);

    Promise.all([
      getTeamMembersIncludingSubTeams(client, teamId),
      fetchAllWorkspaceMembers(client),
      fetchCanEditWorkspaceMembers(),
    ])
      .then(([{ teams, members }, allMembers, canEditReportsTo]) => {
        if (isCancelled) {
          return;
        }

        setData({
          tree: buildTeamTree(teamId, teams),
          members,
          allMembers: [...allMembers].sort((left, right) =>
            formatMemberName(left).localeCompare(formatMemberName(right)),
          ),
          canEditReportsTo,
        });
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setLoadErrorMessage(errorText(error, 'Could not load the team.'));
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [teamId]);

  if (teamId === null || loadErrorMessage !== undefined) {
    return (
      <div style={styles.container}>
        <p style={styles.helper}>
          {loadErrorMessage ?? 'Open a team to see it.'}
        </p>
      </div>
    );
  }

  if (data === undefined) {
    return (
      <div style={styles.container}>
        <p style={styles.helper}>Loading…</p>
      </div>
    );
  }

  const changeReportsTo = async (
    member: TeamMemberRecord,
    reportsToId: string | null,
  ) => {
    setSavingMemberId(member.id);
    setSaveErrorMessage(undefined);

    try {
      await updateReportsTo(new CoreApiClient(), member.id, reportsToId);

      const withNewManager = (candidate: TeamMemberRecord) =>
        candidate.id === member.id ? { ...candidate, reportsToId } : candidate;

      setData({
        ...data,
        members: data.members.map(withNewManager),
        allMembers: data.allMembers.map(withNewManager),
      });
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        setData({ ...data, canEditReportsTo: false });
        setSaveErrorMessage(WORKSPACE_MEMBERS_PERMISSION_MESSAGE);
      } else {
        setSaveErrorMessage(errorText(error, 'Could not save the manager.'));
      }
    } finally {
      setSavingMemberId(undefined);
    }
  };

  const memberCountByTeamId = new Map<string, number>();

  for (const member of data.members) {
    if (member.teamId !== null) {
      memberCountByTeamId.set(
        member.teamId,
        (memberCountByTeamId.get(member.teamId) ?? 0) + 1,
      );
    }
  }

  const memberNameById = new Map(
    data.allMembers.map((member) => [member.id, formatMemberName(member)]),
  );

  const teamNameById = new Map(
    data.tree.map((entry) => [entry.team.id, entry.team.name ?? 'Untitled']),
  );

  return (
    <div style={styles.container}>
      <h3 style={styles.sectionTitle}>Team tree</h3>
      <div>
        {data.tree.map((entry) => (
          <div
            key={entry.team.id}
            style={{
              ...styles.treeRow,
              paddingLeft: `calc(${theme.spacing6} * ${entry.depth})`,
            }}
          >
            {entry.depth === 0 ? (
              <strong>{entry.team.name ?? 'Untitled'}</strong>
            ) : (
              <button
                type="button"
                style={styles.teamLink}
                onClick={() => void openTeam(entry.team.id)}
              >
                {entry.team.name ?? 'Untitled'}
              </button>
            )}
            <span style={styles.count}>
              {memberCountByTeamId.get(entry.team.id) ?? 0} member(s)
            </span>
          </div>
        ))}
      </div>

      <h3 style={styles.sectionTitle}>
        Members, including sub-teams ({data.members.length})
      </h3>
      {data.canEditReportsTo === false && saveErrorMessage === undefined && (
        <p style={styles.helper}>{WORKSPACE_MEMBERS_PERMISSION_MESSAGE}</p>
      )}
      {saveErrorMessage !== undefined && (
        <p style={styles.error}>{saveErrorMessage}</p>
      )}
      {data.members.length === 0 ? (
        <p style={styles.helper}>
          Nobody is on this team yet. Add members in the Details tab.
        </p>
      ) : (
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.headerCell}>Name</th>
              <th style={styles.headerCell}>Email</th>
              <th style={styles.headerCell}>Team</th>
              <th style={styles.headerCell}>Reports to</th>
            </tr>
          </thead>
          <tbody>
            {data.members.map((member) => (
              <tr key={member.id}>
                <td style={styles.cell}>{formatMemberName(member)}</td>
                <td style={styles.cell}>{member.userEmail ?? ''}</td>
                <td style={styles.cell}>
                  {member.teamId !== null
                    ? (teamNameById.get(member.teamId) ?? '')
                    : ''}
                </td>
                <td style={styles.cell}>
                  {data.canEditReportsTo === false ? (
                    member.reportsToId !== null ? (
                      (memberNameById.get(member.reportsToId) ?? '')
                    ) : (
                      ''
                    )
                  ) : (
                    <select
                      aria-label={`${formatMemberName(member)} reports to`}
                      style={styles.select}
                      value={member.reportsToId ?? ''}
                      disabled={savingMemberId !== undefined}
                      onChange={(event) =>
                        void changeReportsTo(
                          member,
                          event.target.value === '' ? null : event.target.value,
                        )
                      }
                    >
                      <option value="">Nobody</option>
                      {data.allMembers
                        .filter(
                          (candidate) =>
                            candidate.id === member.reportsToId ||
                            !wouldCreateReportingCycle(
                              member.id,
                              candidate.id,
                              data.allMembers,
                            ),
                        )
                        .map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>
                            {formatMemberName(candidate)}
                          </option>
                        ))}
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default defineFrontComponent({
  universalIdentifier: TEAM_HIERARCHY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'team-hierarchy',
  description:
    'Shows the sub-teams of a sales team as a tree and every member of the team and its sub-teams, and sets who each member reports to.',
  component: TeamHierarchy,
});
