import { decodeBase64Url, rolesFromAccessToken } from '../jwt';

/** base64url payloads (no padding), as in tokens issued by the backend. */
const PAYLOAD = {
  companion: 'eyJzdWIiOiJ1MSIsInJvbGVzIjpbImNvbXBhbmlvbiIsImN1c3RvbWVyIl19', // {"sub":"u1","roles":["companion","customer"]}
  noRoles: 'eyJzdWIiOiJ1MSJ9', // {"sub":"u1"}
  stringRoles: 'eyJyb2xlcyI6ImNvbXBhbmlvbiJ9', // {"roles":"companion"}
};
const token = (payload: string) => `eyJhbGciOiJIUzI1NiJ9.${payload}.signature`;

describe('rolesFromAccessToken', () => {
  it('reads the roles claim', () => {
    expect(rolesFromAccessToken(token(PAYLOAD.companion))).toEqual(['companion', 'customer']);
  });

  it('returns no roles for missing or unreadable tokens', () => {
    expect(rolesFromAccessToken(undefined)).toEqual([]);
    expect(rolesFromAccessToken('not-a-jwt')).toEqual([]);
    expect(rolesFromAccessToken('a.%%%.c')).toEqual([]);
    expect(rolesFromAccessToken(token(PAYLOAD.noRoles))).toEqual([]);
    expect(rolesFromAccessToken(token(PAYLOAD.stringRoles))).toEqual([]);
  });

  it('decodes base64url including UTF-8 and missing padding', () => {
    // '{"name":"Méera ₹"}' encoded as base64url without padding
    expect(decodeBase64Url('eyJuYW1lIjoiTcOpZXJhIOKCuSJ9')).toBe('{"name":"Méera ₹"}');
  });
});
