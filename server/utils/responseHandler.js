/**
 * Response Handler Utility
 * Standardizes all API responses for consistency
 * 
 * Response format:
 * {
 *   success: true/false,
 *   data: {}, // Object containing response data
 *   message: "Success or error message"
 * }
 */

const STATUS_CODES = require('../constants/statusCodes');
const logger = require('./logger');

/**
 * Send success response
 * @param {Object} req - Express request object (optional, for requestId)
 * @param {Object} res - Express response object
 * @param {Object} data - Response data object
 * @param {string} message - Success message
 * @param {number} statusCode - HTTP status code (default: 200)
 */
const sendSuccess = (req = null, res, data = {}, message = null, statusCode = STATUS_CODES.OK) => {
  // Prevent sending response if headers already sent
  if (res.headersSent) {
    logger.warn('Attempted to send success response after headers were sent', {
      url: req?.url || req?.originalUrl,
      method: req?.method,
      requestId: req?.id,
      statusCode
    });
    return;
  }

  const response = {
    success: true,
    data: data || {}
  };

  if (message) {
    response.message = message;
  }

  // Include requestId if available
  if (req && req.id) {
    response.requestId = req.id;
  }

  return res.status(statusCode).json(response);
};

/**
 * Send error response
 * @param {Object} req - Express request object (optional, for requestId)
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (default: 500)
 * @param {Object} data - Additional error data (optional)
 */
const sendError = (req = null, res, message, statusCode = STATUS_CODES.INTERNAL_SERVER_ERROR, data = {}) => {
  // Prevent sending response if headers already sent
  if (res.headersSent) {
    logger.warn('Attempted to send error response after headers were sent', {
      url: req?.url || req?.originalUrl,
      method: req?.method,
      requestId: req?.id,
      statusCode,
      message
    });
    return;
  }

  const response = {
    success: false,
    data: data || {},
    message: message
  };

  // Include requestId if available
  if (req && req.id) {
    response.requestId = req.id;
  }

  return res.status(statusCode).json(response);
};

module.exports = {
  sendSuccess,
  sendError
};
