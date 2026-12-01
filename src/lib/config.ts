/**
 * Build-time configuration. EXPO_PUBLIC_* values are inlined by the Expo CLI, so they must be read
 * with literal `process.env.EXPO_PUBLIC_X` (no destructuring).
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(
  /\/+$/,
  '',
);

export const DEFAULT_CITY = process.env.EXPO_PUBLIC_DEFAULT_CITY ?? '';

/** "Dev:" buttons appear only in development builds AND when explicitly switched on. */
export function devToolsEnabled(isDev: boolean, flag: string | undefined): boolean {
  return isDev && flag === 'true';
}

export const SHOW_DEV_TOOLS = devToolsEnabled(__DEV__, process.env.EXPO_PUBLIC_SHOW_DEV_TOOLS);
