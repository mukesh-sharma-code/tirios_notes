module.exports = {
  testEnvironment: 'node',
  testMatch: [
    '**/tests/**/*.test.js',
    '**/tests/**/*.spec.js'
  ],
  verbose: true,
  testTimeout: 10000,
  setupFilesAfterEnv: ['<rootDir>/server/tests/setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!@sendgrid|axios|uuid)'
  ]
};

