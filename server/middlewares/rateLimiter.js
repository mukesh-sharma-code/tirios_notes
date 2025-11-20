const rateLimit = require('express-rate-limit');
const { getRedisClient } = require('../config/redis');

// Redis store for rate limiting
const createRedisStore = () => {
  const redisClient = getRedisClient();
  
  if (!redisClient) {
    return undefined; // Fallback to memory store
  }

  return {
    async increment(key) {
      try {
        const count = await redisClient.incr(key);
        if (count === 1) {
          await redisClient.expire(key, 60); // 60 seconds window
        }
        return {
          totalHits: count,
          resetTime: new Date(Date.now() + 60000)
        };
      } catch (error) {
        console.error('Redis rate limit error:', error.message);
        return undefined; // Fallback
      }
    }
  };
};

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'test' ? 10000 : 100, // Very high limit for tests
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  skip: process.env.NODE_ENV === 'test' ? () => false : undefined // Don't skip, just use high limit
});

// Strict rate limiter for write operations
const writeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'test' ? 10000 : 20, // Very high limit for tests
  message: {
    success: false,
    message: 'Too many write requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  skip: process.env.NODE_ENV === 'test' ? () => false : undefined // Don't skip, just use high limit
});

module.exports = {
  apiLimiter,
  writeLimiter
};

