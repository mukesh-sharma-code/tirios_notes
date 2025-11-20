/**
 * Simple Custom Logger
 */
const getTimestamp = () => {
  return new Date().toISOString();
};

const formatMessage = (level, message, meta = {}) => {
  const timestamp = getTimestamp();
  const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${level.toUpperCase()}]: ${message}${metaStr}`;
};

const logger = {
  info: (message, meta = {}) => {
    console.log(formatMessage('info', message, meta));
  },

  error: (message, meta = {}) => {
    console.error(formatMessage('error', message, meta));
  },

  warn: (message, meta = {}) => {
    console.warn(formatMessage('warn', message, meta));
  },

  debug: (message, meta = {}) => {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(formatMessage('debug', message, meta));
    }
  }
};

module.exports = logger;
