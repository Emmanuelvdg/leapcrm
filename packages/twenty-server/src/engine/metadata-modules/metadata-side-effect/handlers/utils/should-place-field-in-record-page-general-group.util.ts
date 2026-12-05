import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

// Standard fields are laid out by the standard view field definitions, and
// system fields (createdAt, createdBy, ...) belong in the System group. Other
// fields go to General, or the first non-System group when there is none.
export const shouldPlaceFieldInRecordPageGeneralGroup = ({
  applicationUniversalIdentifier,
  isSystem,
}: Pick<
  UniversalFlatFieldMetadata,
  'applicationUniversalIdentifier' | 'isSystem'
>): boolean =>
  applicationUniversalIdentifier !==
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER && isSystem !== true;
