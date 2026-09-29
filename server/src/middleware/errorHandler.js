const errorHandler = (err, req, res, next) => {
  if (!err) return next();

  let statusCode = err.statusCode || 500;
  let message = err.message || 'कुछ समस्या हुई। कृपया दोबारा कोशिश करें।';

  if (err.name === 'CastError') {
    statusCode = 404;
    message = 'आइटम नहीं मिला।';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'यह रिकॉर्ड पहले से मौजूद है।';
  } else if (err.name === 'ValidationError') {
    statusCode = 422;
    const key = Object.keys(err.errors || {})[0];
    message = err.errors && err.errors[key] ? err.errors[key].message : 'इनपुट सही नहीं है।';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'सत्र समाप्त हो गया है। कृपया फिर से लॉगिन करें।';
  }

  console.error(`[${new Date().toISOString()}] ${statusCode} - ${err.message}`, err);

  res.status(statusCode).json({ message });
};

export default errorHandler;