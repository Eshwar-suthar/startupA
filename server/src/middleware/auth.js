import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import config from '../config/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, res, next) => {
  let token = null;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) {
    throw new ApiError(401, 'कृपया लॉगिन करें।');
  }

  const decoded = jwt.verify(token, config.jwtSecret);
  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'उपयोगकर्ता नहीं मिला। कृपया फिर से लॉगिन करें।');
  }
  if (user.status !== 'active') {
    throw new ApiError(403, 'आपका खाता निष्क्रिय है। कृपया सहायता से संपर्क करें।');
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  let token = null;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.id);
      if (user && user.status === 'active') {
        req.user = user;
      }
    } catch {
      // ignore invalid tokens on optional routes
    }
  }
  next();
});

export const roleOf = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'कृपया लॉगिन करें।'));
  }
  if (req.user.status !== 'active') {
    return next(new ApiError(403, 'आपका खाता निष्क्रिय है। कृपया सहायता से संपर्क करें।'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'आपके पास इस क्रिया की अनुमति नहीं है।'));
  }
  next();
};