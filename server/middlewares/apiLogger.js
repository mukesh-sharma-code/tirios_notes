const logger = require('../utils/logger');

/**
 * Simple API Request Logger
 * Logs basic request and response information
 */
const apiLogger = (req, res, next) => {
  // Get path from either req.path or req.url
  const path = req.path || (req.url ? req.url.split('?')[0] : '');
  
  // Only log API routes
  if (!path || !path.startsWith('/api')) {
    return next();
  }

  const startTime = Date.now();
  const requestId = req.id || 'no-id';
  const ip = req.ip || req.connection?.remoteAddress || req.socket?.remoteAddress || 'unknown';

  // Log request immediately
  const logMessage = `→ ${req.method} ${path}`;
  const logMeta = {
    requestId: requestId,
    ip: ip
  };
  
  // Use logger, with fallback to console.log
  try {
    logger.info(logMessage, logMeta);
  } catch (err) {
    console.log(`[API] ${logMessage}`, logMeta);
  }

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const responseMessage = `← ${req.method} ${path} ${res.statusCode} (${duration}ms)`;
    try {
      logger.info(responseMessage, { requestId: requestId });
    } catch (err) {
      console.log(`[API] ${responseMessage}`, { requestId: requestId });
    }
  });

  // Also log on close (in case response doesn't finish normally)
  res.on('close', () => {
    if (!res.finished) {
      const duration = Date.now() - startTime;
      logger.warn(`← ${req.method} ${path} CLOSED (${duration}ms)`, {
        requestId: requestId
      });
    }
  });

  next();
};

module.exports = apiLogger;

