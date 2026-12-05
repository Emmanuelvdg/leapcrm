import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { SALES_ACTIVITY_OBJECT_NAME_SINGULAR } from 'src/constants/activity-settings';
import {
  type ActivitySelectOption,
  toActivitySelectOptions,
} from 'src/utils/activity-select-options';

const MAX_OBJECTS = 1_000;
const MAX_ACTIVITY_FIELDS = 200;

export type ActivitySelectOptions = {
  types: ActivitySelectOption[];
  outcomes: ActivitySelectOption[];
};

// Admins edit the type and outcome lists in the data model, so the current
// options are read from metadata rather than from the app's starting set.
export const fetchActivitySelectOptions =
  async (): Promise<ActivitySelectOptions> => {
    const metadataClient = new MetadataApiClient();

    const { objects } = await metadataClient.query({
      objects: {
        __args: { paging: { first: MAX_OBJECTS }, filter: {} },
        edges: { node: { id: true, nameSingular: true } },
      },
    });

    const activityObjectId = (
      (objects?.edges ?? []) as {
        node: { id: string; nameSingular: string };
      }[]
    ).find(
      (edge) => edge.node.nameSingular === SALES_ACTIVITY_OBJECT_NAME_SINGULAR,
    )?.node.id;

    if (activityObjectId === undefined) {
      return { types: [], outcomes: [] };
    }

    const { fields } = await metadataClient.query({
      fields: {
        __args: {
          paging: { first: MAX_ACTIVITY_FIELDS },
          filter: { objectMetadataId: { eq: activityObjectId } },
        },
        edges: { node: { name: true, options: true } },
      },
    });

    const activityFields = (
      (fields?.edges ?? []) as { node: { name: string; options: unknown } }[]
    ).map((edge) => edge.node);
    const optionsOf = (fieldName: string) =>
      toActivitySelectOptions(
        activityFields.find((field) => field.name === fieldName)?.options,
      );

    return { types: optionsOf('activityType'), outcomes: optionsOf('outcome') };
  };
