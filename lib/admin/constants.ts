/**
 * Admin Dashboard Constants
 * Locked values for spacing, timing, icons, and layout to ensure consistency.
 * DO NOT CHANGE — these are locked design tokens.
 */

export const ADMIN_SESSION_COOKIE = 'admin_session';

// Layout & Spacing
export const CONTENT_PADDING = {
  mobile: 16,
  tablet: 24,
  desktop: 32,
} as const;

export const SECTION_GAP = 24;
export const CARD_PADDING = 20;
export const TABLE_ROW_HEIGHT = 52;

// Icon Sizes
export const NAV_ICON_SIZE = 18;
export const TABLE_ICON_SIZE = 16;
export const FORM_ICON_SIZE = 16;

// Timings & Intervals
export const SEARCH_DEBOUNCE_MS = 300;
export const AUTOSAVE_MS = 30000;
export const SESSION_TIMEOUT_MS = 7200000; // 2 hours
export const SESSION_WARN_MS = 300000;      // 5 minutes before timeout

// Stock
export const LOW_STOCK_THRESHOLD = 5;

// Breakpoints
export const BREAKPOINTS = {
  mobile: 640,
  tablet: 1024,
} as const;

// Sidebar
export const SIDEBAR_WIDTH = 220;
export const SIDEBAR_RAIL_WIDTH = 60;

// Nav collapse localStorage key
export const NAV_STATE_KEY = 'yipn-nav-state';
export const BELL_LAST_READ_KEY = 'yipn-bell-last-read';

// Default nav collapse state
export const DEFAULT_NAV_STATE = {
  content: true,
  commerce: false,
  engagement: false,
} as const;
