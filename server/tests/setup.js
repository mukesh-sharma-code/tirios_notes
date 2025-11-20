// Test setup file
// This runs before all tests

// Suppress console logs during tests (optional)
// Uncomment if you want cleaner test output
// global.console = {
//   ...console,
//   log: jest.fn(),
//   debug: jest.fn(),
//   info: jest.fn(),
//   warn: jest.fn(),
//   error: jest.fn(),
// };

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '3099';

// Mock Redis to avoid connection issues in tests
jest.mock('../config/redis', () => ({
  connectRedis: jest.fn().mockResolvedValue(null),
  getRedisClient: jest.fn().mockReturnValue(null),
  disconnectRedis: jest.fn().mockResolvedValue(undefined)
}));

// Mock sendEmail to avoid SendGrid ES module issues
jest.mock('../utils/sendEmail', () => {
  return jest.fn().mockResolvedValue(undefined);
});

// Mock axios to avoid ES module issues
jest.mock('axios', () => {
  return {
    get: jest.fn().mockResolvedValue({ data: {} }),
    post: jest.fn().mockResolvedValue({ data: {} }),
    put: jest.fn().mockResolvedValue({ data: {} }),
    delete: jest.fn().mockResolvedValue({ data: {} }),
    default: {
      get: jest.fn().mockResolvedValue({ data: {} }),
      post: jest.fn().mockResolvedValue({ data: {} }),
      put: jest.fn().mockResolvedValue({ data: {} }),
      delete: jest.fn().mockResolvedValue({ data: {} })
    }
  };
});

// Mock uuid to avoid ES module issues
jest.mock('uuid', () => {
  return {
    v4: jest.fn(() => 'mock-uuid-v4-' + Math.random().toString(36).substring(7)),
    v1: jest.fn(() => 'mock-uuid-v1-' + Math.random().toString(36).substring(7))
  };
});

