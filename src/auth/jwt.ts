/**
 * Read the claims of our own access token, for DISPLAY decisions only (e.g. whether to offer
 * "Switch to companion mode"). The signature is not checked here; the server checks the token and
 * the role on every request, so a tampered token only changes which buttons are shown.
 */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** base64url -> UTF-8 string, without relying on atob/Buffer (not on every JS engine). */
export function decodeBase64Url(input: string): string {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of b64) {
    if (ch === '=') break;
    const value = ALPHABET.indexOf(ch);
    if (value < 0) throw new Error('Invalid base64');
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return decodeURIComponent(bytes.map((b) => `%${b.toString(16).padStart(2, '0')}`).join(''));
}

/** Roles in the access token (`roles` claim), or [] when the token cannot be read. */
export function rolesFromAccessToken(token: string | null | undefined): string[] {
  if (!token) return [];
  const payload = token.split('.')[1];
  if (!payload) return [];
  try {
    const claims = JSON.parse(decodeBase64Url(payload)) as { roles?: unknown };
    return Array.isArray(claims.roles)
      ? claims.roles.filter((r): r is string => typeof r === 'string')
      : [];
  } catch {
    return [];
  }
}

export const COMPANION_ROLE = 'companion';
