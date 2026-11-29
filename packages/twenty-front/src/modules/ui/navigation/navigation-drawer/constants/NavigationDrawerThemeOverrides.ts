import { type ThemeOverrides } from 'twenty-ui/theme-constants';

// The drawer renders with the dark theme scoped to it, on the site's ink
// (#091324) instead of the dark theme's surface, so the navigation reads as a
// brand panel in both light and dark mode, like the hero on clicksy.ai.
export const NAVIGATION_DRAWER_THEME_OVERRIDES: ThemeOverrides = {
  '--t-background-primary': 'color(display-p3 0.044 0.073 0.136)',
  '--t-background-secondary': 'color(display-p3 0.044 0.073 0.136)',
  '--t-background-tertiary': 'color(display-p3 0.087 0.117 0.175)',
  '--t-background-quaternary': 'color(display-p3 0.121 0.148 0.207)',
  '--t-background-transparent-primary':
    'color(display-p3 0.044 0.073 0.136 / 0.95)',
  '--t-background-transparent-secondary':
    'color(display-p3 0.044 0.073 0.136 / 0.9)',
  '--t-border-color-light': 'color(display-p3 0.121 0.148 0.207)',
  '--t-border-color-medium': 'color(display-p3 0.164 0.191 0.246)',
  '--t-border-color-strong': 'color(display-p3 0.219 0.246 0.297)',
};
