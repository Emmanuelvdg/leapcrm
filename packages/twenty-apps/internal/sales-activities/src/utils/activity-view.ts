export const activityViewColumn = (
  universalIdentifier: string,
  fieldMetadataUniversalIdentifier: string,
  position: number,
  size: number,
) => ({
  universalIdentifier,
  fieldMetadataUniversalIdentifier,
  position,
  isVisible: true,
  size,
});

// Relation filters store their value as a JSON string; the front swaps
// isCurrentWorkspaceMemberSelected for whoever opens the view.
export const OWNER_IS_ME_FILTER_VALUE = JSON.stringify({
  isCurrentWorkspaceMemberSelected: true,
  selectedRecordIds: [],
});

// Without a time zone suffix the front resolves the week in the viewer's zone
// and with the viewer's first day of the week.
export const THIS_WEEK_RELATIVE_DATE_FILTER_VALUE = 'THIS_1_WEEK';
