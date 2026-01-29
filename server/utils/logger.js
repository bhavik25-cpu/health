/**
 * Centralized logging utility for the healthcare application
 * Supports different log levels and formats for development/production
 */

const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

const currentLevel = process.env.LOG_LEVEL 
  ? LOG_LEVELS[process.env.LOG_LEVEL.toUpperCase()] || LOG_LEVELS.INFO
  : LOG_LEVELS.INFO;

const isProduction = process.env.NODE_ENV === 'production';

// Sanitize sensitive data from logs
const sanitize = (data) => {
  if (!data) return data;
  
  const sensitiveFields = ['password', 'token', 'authorization', 'jwt', 'secret', 'apiKey', 'api_key'];
  
  if (typeof data === 'object') {
    const sanitized = Array.isArray(data) ? [...data] : { ...data };
    for (const key of Object.keys(sanitized)) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof sanitized[key] === 'object') {
        sanitized[key] = sanitize(sanitized[key]);
      }
    }
    return sanitized;
  }
  
  return data;
};

// Format log entry
const formatLog = (level, message, meta = {}) => {
  const timestamp = new Date().toISOString();
  const sanitizedMeta = sanitize(meta);
  
  if (isProduction) {
    // JSON format for production (easier to parse by log aggregators)
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...sanitizedMeta
    });
  }
  
  // Human-readable format for development
  const metaStr = Object.keys(sanitizedMeta).length > 0 
    ? '\n  ' + JSON.stringify(sanitizedMeta, null, 2).split('\n').join('\n  ')
    : '';
  
  const levelColors = {
    ERROR: '\x1b[31m', // Red
    WARN: '\x1b[33m',  // Yellow
    INFO: '\x1b[36m',  // Cyan
    DEBUG: '\x1b[35m'  // Magenta
  };
  const reset = '\x1b[0m';
  const color = levelColors[level] || '';
  
  return `${color}[${timestamp}] ${level}${reset}: ${message}${metaStr}`;
};

// Logger functions
const logger = {
  error: (message, meta = {}) => {
    if (currentLevel >= LOG_LEVELS.ERROR) {
      console.error(formatLog('ERROR', message, meta));
    }
  },
  
  warn: (message, meta = {}) => {
    if (currentLevel >= LOG_LEVELS.WARN) {
      console.warn(formatLog('WARN', message, meta));
    }
  },
  
  info: (message, meta = {}) => {
    if (currentLevel >= LOG_LEVELS.INFO) {
      console.info(formatLog('INFO', message, meta));
    }
  },
  
  debug: (message, meta = {}) => {
    if (currentLevel >= LOG_LEVELS.DEBUG) {
      console.log(formatLog('DEBUG', message, meta));
    }
  },
  
  // Log HTTP request
  logRequest: (req, res, duration) => {
    const meta = {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user?.id || 'anonymous',
      ip: req.ip
    };
    
    if (res.statusCode >= 400) {
      logger.warn(`${req.method} ${req.path} - ${res.statusCode}`, meta);
    } else {
      logger.info(`${req.method} ${req.path} - ${res.statusCode}`, meta);
    }
  },
  
  // Log error with full context
  logError: (error, req = null) => {
    const meta = {
      errorName: error.name,
      errorMessage: error.message,
      stack: error.stack,
      ...(req && {
        method: req.method,
        path: req.path,
        userId: req.user?.id,
        body: sanitize(req.body)
      })
    };
    
    logger.error(error.message, meta);
  }
};

module.exports = logger;
