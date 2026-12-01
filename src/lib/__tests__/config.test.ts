import { devToolsEnabled } from '../config';

describe('devToolsEnabled', () => {
  it('needs both a dev build and EXPO_PUBLIC_SHOW_DEV_TOOLS=true', () => {
    expect(devToolsEnabled(true, 'true')).toBe(true);
    expect(devToolsEnabled(false, 'true')).toBe(false); // production bundle
    expect(devToolsEnabled(true, undefined)).toBe(false);
    expect(devToolsEnabled(true, 'false')).toBe(false);
    expect(devToolsEnabled(true, '1')).toBe(false);
  });
});
