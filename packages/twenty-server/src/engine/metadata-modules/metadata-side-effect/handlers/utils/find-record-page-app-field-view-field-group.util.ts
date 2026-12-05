import { getSystemViewFieldGroupUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { RECORD_PAGE_VIEW_FIELD_GROUP_NAMES } from 'src/engine/metadata-modules/view-field-group/constants/record-page-view-field-group-names.constant';

type RecordPageViewFieldGroup = {
  universalIdentifier: string;
  position: number;
};

// Not every record page has a General group (Opportunity's are Deal,
// Relations and System), so app fields fall back to the first group that is
// not System. Groups are matched by universal identifier, not label, because
// users can rename groups.
export const findRecordPageAppFieldViewFieldGroup = <
  TViewFieldGroup extends RecordPageViewFieldGroup,
>({
  activeFlatViewFieldGroups,
  objectMetadataApplicationUniversalIdentifier,
  recordPageViewUniversalIdentifier,
}: {
  activeFlatViewFieldGroups: TViewFieldGroup[];
  objectMetadataApplicationUniversalIdentifier: string;
  recordPageViewUniversalIdentifier: string;
}): TViewFieldGroup | undefined => {
  const [
    generalViewFieldGroupUniversalIdentifier,
    systemViewFieldGroupUniversalIdentifier,
  ] = [
    RECORD_PAGE_VIEW_FIELD_GROUP_NAMES.GENERAL,
    RECORD_PAGE_VIEW_FIELD_GROUP_NAMES.SYSTEM,
  ].map((name) =>
    getSystemViewFieldGroupUniversalIdentifier({
      objectMetadataApplicationUniversalIdentifier,
      viewUniversalIdentifier: recordPageViewUniversalIdentifier,
      name,
    }),
  );

  const generalFlatViewFieldGroup = activeFlatViewFieldGroups.find(
    (group) =>
      group.universalIdentifier === generalViewFieldGroupUniversalIdentifier,
  );

  if (isDefined(generalFlatViewFieldGroup)) {
    return generalFlatViewFieldGroup;
  }

  return activeFlatViewFieldGroups
    .filter(
      (group) =>
        group.universalIdentifier !== systemViewFieldGroupUniversalIdentifier,
    )
    .reduce<TViewFieldGroup | undefined>(
      (firstGroup, group) =>
        !isDefined(firstGroup) || group.position < firstGroup.position
          ? group
          : firstGroup,
      undefined,
    );
};
