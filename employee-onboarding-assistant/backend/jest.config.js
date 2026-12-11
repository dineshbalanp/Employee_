module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/jestEnv.js'],
  testTimeout: 60000,
  verbose: true,
  forceExit: true,
  clearMocks: true,
};
