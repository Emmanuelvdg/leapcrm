import * as RadixColors from '@radix-ui/colors';

// clicksy.ai blue (#2563EB) is forced at step 9 and its hover (#1D4ED8) at
// steps 10 and 11, so primary buttons, active states and blue text match the
// site and blue text keeps 4.5:1 on white and sunk surfaces. The other steps
// are Radix's indigo ramp, the closest in hue.
const BRAND_BLUE_LIGHT = {
  ...RadixColors.indigoP3,
  indigo9: 'color(display-p3 0.213 0.383 0.889)',
  indigo10: 'color(display-p3 0.167 0.302 0.816)',
  indigo11: 'color(display-p3 0.167 0.302 0.816)',
};

export const ACCENT_LIGHT = {
  primary: BRAND_BLUE_LIGHT.indigo5,
  secondary: BRAND_BLUE_LIGHT.indigo5,
  tertiary: BRAND_BLUE_LIGHT.indigo3,
  // Brand blue tint (#E9EFFD): selected rows stay readable as selected.
  quaternary: 'color(display-p3 0.918 0.936 0.987)',
  accent3570: BRAND_BLUE_LIGHT.indigo8,
  accent4060: BRAND_BLUE_LIGHT.indigo8,
  accent1: BRAND_BLUE_LIGHT.indigo1,
  accent2: BRAND_BLUE_LIGHT.indigo2,
  accent3: BRAND_BLUE_LIGHT.indigo3,
  accent4: BRAND_BLUE_LIGHT.indigo4,
  accent5: BRAND_BLUE_LIGHT.indigo5,
  accent6: BRAND_BLUE_LIGHT.indigo6,
  accent7: BRAND_BLUE_LIGHT.indigo7,
  accent8: BRAND_BLUE_LIGHT.indigo8,
  accent9: BRAND_BLUE_LIGHT.indigo9,
  accent10: BRAND_BLUE_LIGHT.indigo10,
  accent11: BRAND_BLUE_LIGHT.indigo11,
  accent12: BRAND_BLUE_LIGHT.indigo12,
};
