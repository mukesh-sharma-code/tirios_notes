const { v4: uuidv4 } = require('uuid');

/**
 * Middleware to add request ID to all requests
 * Helps with tracing and debugging
 */
const requestIdMiddleware = (req, res, next) => {
  // Use existing request ID from header or generate new one
  req.id = req.headers['x-request-id'] || uuidv4();
  
  // Set response header
  res.setHeader('X-Request-ID', req.id);
  
  // Add to response locals for logging
  res.locals.requestId = req.id;
  
  next();
};

module.exports = requestIdMiddleware;

