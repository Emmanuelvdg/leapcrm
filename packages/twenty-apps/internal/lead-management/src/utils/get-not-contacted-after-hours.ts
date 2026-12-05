import {
  DEFAULT_NOT_CONTACTED_AFTER_HOURS,
  NOT_CONTACTED_AFTER_HOURS_VARIABLE_NAME,
} from 'src/constants/follow-up-settings';

// Application variables are injected into process.env on every execution.
export const getNotContactedAfterHours = (): number => {
  const parsedValue = Number(
    process.env[NOT_CONTACTED_AFTER_HOURS_VARIABLE_NAME],
  );

  return Number.isFinite(parsedValue) && parsedValue > 0
    ? parsedValue
    : DEFAULT_NOT_CONTACTED_AFTER_HOURS;
};
