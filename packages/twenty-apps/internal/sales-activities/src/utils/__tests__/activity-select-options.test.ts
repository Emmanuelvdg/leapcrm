import { describe, expect, it } from 'vitest';

import {
  buildActivitySubject,
  formatPersonName,
} from 'src/utils/activity-record';
import {
  findOptionLabel,
  formatDuration,
  toActivitySelectOptions,
} from 'src/utils/activity-select-options';

describe('toActivitySelectOptions', () => {
  it('orders options by position and keeps their label and color', () => {
    expect(
      toActivitySelectOptions([
        { value: 'DEMO', label: 'Demo', color: 'orange', position: 3 },
        { value: 'CALL', label: 'Call', color: 'blue', position: 0 },
      ]),
    ).toEqual([
      { value: 'CALL', label: 'Call', color: 'blue', position: 0 },
      { value: 'DEMO', label: 'Demo', color: 'orange', position: 3 },
    ]);
  });

  it('ignores malformed options and anything that is not a list', () => {
    expect(
      toActivitySelectOptions([null, { label: 'No value' }, 'CALL']),
    ).toEqual([]);
    expect(toActivitySelectOptions(undefined)).toEqual([]);
  });

  it('falls back to the value when an option has no label', () => {
    expect(toActivitySelectOptions([{ value: 'WEBINAR' }])[0].label).toBe(
      'WEBINAR',
    );
  });
});

describe('findOptionLabel', () => {
  const options = toActivitySelectOptions([
    { value: 'SITE_VISIT', label: 'Site visit', position: 0 },
  ]);

  it('uses the admin-defined label', () => {
    expect(findOptionLabel('SITE_VISIT', options)).toBe('Site visit');
  });

  it('humanizes a value whose option was removed', () => {
    expect(findOptionLabel('PRODUCT_DEMO', options)).toBe('Product demo');
  });

  it('returns null for no value', () => {
    expect(findOptionLabel(null, options)).toBeNull();
    expect(findOptionLabel('', options)).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats minutes, hours and both', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(95)).toBe('1 h 35 min');
  });

  it('hides empty or meaningless durations', () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(0)).toBeNull();
    expect(formatDuration(-5)).toBeNull();
  });
});

describe('activity naming', () => {
  it('joins the parts of a name that are present', () => {
    expect(formatPersonName({ firstName: 'Asha', lastName: 'Rao' })).toBe(
      'Asha Rao',
    );
    expect(formatPersonName({ firstName: 'Asha', lastName: '' })).toBe('Asha');
    expect(formatPersonName(null)).toBe('');
  });

  it('names the activity after its target', () => {
    expect(buildActivitySubject(' Acme ')).toBe('Activity with Acme');
    expect(buildActivitySubject('')).toBe('New activity');
  });
});
