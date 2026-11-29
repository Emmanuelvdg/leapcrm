import * as RadixColors from '@radix-ui/colors';

// See AccentLight.ts. Step 9 stays the exact brand blue for buttons; text uses
// Radix's lighter dark-indigo steps, which stay legible on the ink surface.
const BRAND_BLUE_DARK = {
  ...RadixColors.indigoDarkP3,
  indigo9: 'color(display-p3 0.213 0.383 0.889)',
};

export const ACCENT_DARK = {
  primary: BRAND_BLUE_DARK.indigo5,
  secondary: BRAND_BLUE_DARK.indigo5,
  tertiary: BRAND_BLUE_DARK.indigo3,
  quaternary: 'color(display-p3 0.072 0.116 0.234)',
  accent3570: BRAND_BLUE_DARK.indigo8,
  accent4060: BRAND_BLUE_DARK.indigo8,
  accent1: BRAND_BLUE_DARK.indigo1,
  accent2: BRAND_BLUE_DARK.indigo2,
  accent3: BRAND_BLUE_DARK.indigo3,
  accent4: BRAND_BLUE_DARK.indigo4,
  accent5: BRAND_BLUE_DARK.indigo5,
  accent6: BRAND_BLUE_DARK.indigo6,
  accent7: BRAND_BLUE_DARK.indigo7,
  accent8: BRAND_BLUE_DARK.indigo8,
  accent9: BRAND_BLUE_DARK.indigo9,
  accent10: BRAND_BLUE_DARK.indigo10,
  accent11: BRAND_BLUE_DARK.indigo11,
  accent12: BRAND_BLUE_DARK.indigo12,
};
