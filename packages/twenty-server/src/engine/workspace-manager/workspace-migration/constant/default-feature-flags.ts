import { FeatureFlagKey } from 'twenty-shared/types';

export const DEFAULT_FEATURE_FLAGS = [
  FeatureFlagKey.IS_REST_METADATA_API_NEW_FORMAT_DIRECT,
  FeatureFlagKey.IS_EMAIL_GROUP_ENABLED,
  FeatureFlagKey.IS_PROSPECTING_ENABLED,
  FeatureFlagKey.IS_ICP_ANALYSIS_ENABLED,
  FeatureFlagKey.IS_CALENDAR_WEEK_VIEW_ENABLED,
  FeatureFlagKey.IS_LIST_VIEW_ENABLED,
  FeatureFlagKey.IS_NATIVE_CALL_RECORDING_TABS_ENABLED,
] as const satisfies FeatureFlagKey[];
