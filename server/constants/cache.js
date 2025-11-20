/**
 * Cache Configuration Constants
 */
module.exports = {
  TTL: parseInt(process.env.CACHE_TTL, 10) || 300, // 5 minutes default
  KEYS: {
    LIST: 'notes:list', // Redis LIST containing note IDs
    NOTE: (id) => `note:${id}`, // Individual note cache
  }
};

