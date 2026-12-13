import config from '../config/index.js';

const dbFailurePattern =
  /buffering timed out|MongoNotConnectedError|MongoServerSelectionError|MongoTimeoutError|not connected|connection closed|ECONNREFUSED|ETIMEDOUT/i;

const errorHandler = (err, req, res, next) => {
  if (!err) return next();
  if (res.headersSent) return next(err);

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error.';

  if (err.name === 'CastError') {
    statusCode = 404;
    message = 'Resource not found.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = field ? `${field} already exists.` : 'Duplicate value already exists.';
  } else if (err.name === 'ValidationError') {
    statusCode = 422;
    const key = Object.keys(err.errors || {})[0];
    message = (err.errors && err.errors[key] && err.errors[key].message) || 'Invalid input.';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session is invalid or expired. Please log in again.';
  } else if (dbFailurePattern.test(`${err.name || ''} ${err.message || ''}`)) {
    statusCode = 503;
    message = 'Database is temporarily unavailable. Please try again shortly.';
  }

  const isOperational = err.isOperational === true || statusCode < 500 || statusCode === 503;
  const responseMessage =
    statusCode >= 500 && !isOperational && config.env === 'production'
      ? 'Internal server error.'
      : message;

  const body = { success: false, message: responseMessage };
  if (config.env === 'development' && err.stack) {
    body.stack = err.stack;
  }

  const stamp = new Date().toISOString();
  if (statusCode >= 500) {
    console.error(`[${stamp}] ${req.method} ${req.originalUrl} ${statusCode} - ${err.message}`);
    if (config.env !== 'production' && err.stack) console.error(err.stack);
  } else if (config.env !== 'production') {
    console.warn(`[${stamp}] ${req.method} ${req.originalUrl} ${statusCode} - ${responseMessage}`);
  }

  return res.status(statusCode).json(body);
};

export default errorHandler;
