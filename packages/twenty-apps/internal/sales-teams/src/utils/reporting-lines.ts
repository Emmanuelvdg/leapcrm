export type ReportingLineNode = {
  id: string;
  reportsToId: string | null;
};

// True when picking candidateManagerId as the manager of memberId would close
// a loop: the candidate is the member, or already reports to the member
// directly or through a chain of managers.
export const wouldCreateReportingCycle = (
  memberId: string,
  candidateManagerId: string,
  members: ReportingLineNode[],
): boolean => {
  const reportsToIdByMemberId = new Map(
    members.map((member) => [member.id, member.reportsToId]),
  );
  const visitedMemberIds = new Set<string>();
  let currentId: string | null | undefined = candidateManagerId;

  // Existing data may already hold a loop that does not pass through the
  // member; the visited set stops the walk there instead of spinning forever.
  while (
    currentId !== null &&
    currentId !== undefined &&
    !visitedMemberIds.has(currentId)
  ) {
    if (currentId === memberId) {
      return true;
    }

    visitedMemberIds.add(currentId);
    currentId = reportsToIdByMemberId.get(currentId);
  }

  return false;
};
