import rateLimit from 'express-rate-limit';

const WINDOW_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const isProd = process.env.NODE_ENV === 'production';

// Escape hatch for local development only — never honoured in production.
const disabled = !isProd && process.env.DISABLE_RATE_LIMIT === 'true';

const limitFor = (envName, fallback) => {
  const n = Number(process.env[envName]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

/**
 * 429 handler that tells the client exactly how long to wait. Without this the
 * UI can only say "बहुत अधिक अनुरोध", which looks like a broken app rather than
 * a temporary limit the user should wait out.
 */
const tooMany = (text) => (req, res, next, options) => {
  const retryAfter = Math.max(1, Math.ceil((options?.windowMs || WINDOW_MS) / 1000));
  res.setHeader('Retry-After', retryAfter);
  res.status(options?.statusCode || 429).json({ message: text, retryAfter });
};

const base = {
  windowMs: WINDOW_MS,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => disabled,
  handler: tooMany('बहुत अधिक अनुरोध। कृपया कुछ समय बाद पुनः प्रयास करें।'),
};

// Auth routes have their own limiters below and must never be blocked by the
// general API budget — otherwise browsing the app can lock a user out of being
// able to log in at all.
const isAuthRoute = (req) => req.path.startsWith('/auth');
const isHealthCheck = (req) => req.path === '/health';
const isRead = (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS';

/**
 * General API budget. Reads are cheap and the SPA fires many per page view, so
 * they get a generous budget; writes get a tighter one to still stop spam.
 */
export const apiLimiter = rateLimit({
  ...base,
  max: limitFor('RATE_LIMIT_MAX', 1000),
  skip: (req) => disabled || isAuthRoute(req) || isHealthCheck(req),
});

export const writeLimiter = rateLimit({
  ...base,
  max: limitFor('WRITE_RATE_LIMIT_MAX', 300),
  skip: (req) => disabled || isAuthRoute(req) || isHealthCheck(req) || isRead(req),
});

/**
 * Brute-force protection counts only FAILED logins, so someone who signs in and
 * out repeatedly is never locked out of their own account.
 */
export const loginLimiter = rateLimit({
  ...base,
  max: limitFor('LOGIN_RATE_LIMIT_MAX', 20),
  skipSuccessfulRequests: true,
  handler: tooMany('बहुत अधिक गलत लॉगिन प्रयास। कृपया कुछ समय बाद पुनः प्रयास करें।'),
});

export const registerLimiter = rateLimit({
  ...base,
  windowMs: HOUR_MS,
  // Deliberately generous: many genuine users share one public IP (office,
  // college or carrier NAT), so a tight cap here blocks real signups.
  max: limitFor('REGISTER_RATE_LIMIT_MAX', 30),
  handler: tooMany('बहुत अधिक पंजीकरण प्रयास। कृपया कुछ समय बाद पुनः प्रयास करें।'),
});

export const forgotPasswordLimiter = rateLimit({
  ...base,
  max: limitFor('FORGOT_RATE_LIMIT_MAX', 5),
  handler: tooMany('बहुत अधिक पासवर्ड रीसेट प्रयास। कृपया कुछ समय बाद पुनः प्रयास करें।'),
});

export const paymentLimiter = rateLimit({
  ...base,
  max: limitFor('PAYMENT_RATE_LIMIT_MAX', 60),
});
