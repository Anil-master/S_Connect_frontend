/**
 * Live-backend smoke test (npm run test:e2e). Plain Node environment so the real fetch is used
 * (the jest-expo preset stubs networking); reuses jest-expo's Babel transform.
 */
const expoPreset = require('jest-expo/jest-preset');

module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/e2e/**/*.e2e.test.ts'],
  transform: expoPreset.transform,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
