/**
 * Service Configuration Constants
 */
module.exports = {
  MAX_NOTES: parseInt(process.env.MAX_NOTES, 10) || 10000,
  REQUEST_TIMEOUT: parseInt(process.env.REQUEST_TIMEOUT, 10) || 30000, // 30 seconds
  BODY_SIZE_LIMIT: process.env.BODY_SIZE_LIMIT || '10mb'
};

