export type ActivitySelectOption = {
  value: string;
  label: string;
  color: string | null;
  position: number;
};

const isOptionLike = (
  option: unknown,
): option is {
  value: string;
  label?: unknown;
  color?: unknown;
  position?: unknown;
} =>
  typeof option === 'object' &&
  option !== null &&
  typeof (option as { value?: unknown }).value === 'string';

export const toActivitySelectOptions = (
  options: unknown,
): ActivitySelectOption[] =>
  Array.isArray(options)
    ? options
        .filter(isOptionLike)
        .map((option, index) => ({
          value: option.value,
          label:
            typeof option.label === 'string' && option.label.trim() !== ''
              ? option.label
              : option.value,
          color: typeof option.color === 'string' ? option.color : null,
          position:
            typeof option.position === 'number' ? option.position : index,
        }))
        .sort((left, right) => left.position - right.position)
    : [];

const humanize = (value: string): string => {
  const words = value.toLowerCase().split('_').filter(Boolean).join(' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
};

// Admins can rename or remove options after activities were logged, so a
// value missing from the list still gets a readable label.
export const findOptionLabel = (
  value: string | null,
  options: ActivitySelectOption[],
): string | null => {
  if (value === null || value === '') {
    return null;
  }

  return (
    options.find((option) => option.value === value)?.label ?? humanize(value)
  );
};

export const formatDuration = (minutes: number | null): string | null => {
  if (minutes === null || !Number.isFinite(minutes) || minutes <= 0) {
    return null;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);

  if (hours === 0) {
    return `${remainingMinutes} min`;
  }

  return remainingMinutes === 0
    ? `${hours} h`
    : `${hours} h ${remainingMinutes} min`;
};
