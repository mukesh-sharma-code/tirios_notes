const redis = require('redis');
const logger = require('../utils/logger');

let redisClient = null;

const connectRedis = async () => {
  try {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisClient = redis.createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 5000, // 5 second timeout
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            logger.warn('Redis: Max reconnection attempts reached');
            return new Error('Max reconnection attempts reached');
          }
          return Math.min(retries * 100, 3000);
        }
      }
    });

    redisClient.on('error', (err) => {
      // Only log if it's not a connection refused (Redis not running)
      if (err.code !== 'ECONNREFUSED') {
        logger.warn('Redis Client Error', { message: err.message });
      }
    });

    redisClient.on('connect', () => {
      logger.info('✅ Redis connected successfully');
    });

    redisClient.on('ready', () => {
      logger.info('✅ Redis client ready');
    });

    // Set connection timeout
    await Promise.race([
      redisClient.connect(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 5000)
      )
    ]);
    
    return redisClient;
  } catch (error) {
    // Check if it's a connection refused error (Redis not running)
    const isConnectionRefused = error.code === 'ECONNREFUSED' || 
                                error.message?.includes('ECONNREFUSED') ||
                                error.message?.includes('Connection timeout');
    
    if (isConnectionRefused) {
      logger.warn('⚠️  Redis not available (optional service)', {
        message: 'Redis is not running. The app will continue without caching.',
        hint: 'To enable: docker run -d -p 6379:6379 redis:latest'
      });
    } else {
      logger.error('Redis connection error', {
        message: error.message,
        code: error.code
      });
    }
    
    // Return null if Redis is not available - app should still work
    return null;
  }
};

const getRedisClient = () => {
  return redisClient;
};

const disconnectRedis = async () => {
  if (redisClient) {
    try {
      await redisClient.quit();
      logger.info('Redis disconnected');
    } catch (error) {
      logger.warn('Error disconnecting Redis', { message: error.message });
    }
  }
};

module.exports = {
  connectRedis,
  getRedisClient,
  disconnectRedis
};

