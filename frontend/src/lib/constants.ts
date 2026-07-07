/**
 * constants.ts
 *
 * Single source of truth for all shared string literals used across the app.
 * Import from here instead of hardcoding strings inline.
 */

// ─── Robot status ──────────────────────────────────────────────────────────────

export const ROBOT_STATUS = {
  ONLINE: 'online',
  OFFLINE: 'offline',
} as const

// ─── Ant Design semantic values ────────────────────────────────────────────────

/** Ant Design `<Tag color>` values */
export const TAG_COLOR = {
  SUCCESS: 'success',
  ERROR: 'error',
} as const

/** Ant Design `<Text type>` values */
export const TEXT_TYPE = {
  SUCCESS: 'success',
  DANGER: 'danger',
  SECONDARY: 'secondary',
} as const

// ─── UI labels ─────────────────────────────────────────────────────────────────

export const LABEL = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  CONNECTED: 'Connected',
  DISCONNECTED: 'Disconnected',
  STREAM_CONNECTED: 'Stream Connected',
  STREAM_DISCONNECTED: 'Stream Disconnected',
  BACK_TO_DASHBOARD: 'Back to Dashboard',
  LOADING: 'Loading...',
  STATUS: 'Status',
} as const

// ─── Date / time formats ───────────────────────────────────────────────────────

export const DATE_FORMAT = {
  /** Short time label used on chart X-axis ticks, e.g. "14:30" */
  TIME: 'HH:mm',
  /** Full timestamp used in chart tooltips, e.g. "2026-07-07 14:30:00" */
  DATETIME: 'YYYY-MM-DD HH:mm:ss',
} as const

// ─── WebSocket ─────────────────────────────────────────────────────────────────

export const WS_PATH = {
  DASHBOARD: '/dashboard',
} as const
