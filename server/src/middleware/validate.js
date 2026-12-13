import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

export const runValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const first = errors.array({ onlyFirstError: true })[0];
  return next(new ApiError(422, first?.msg || 'Invalid input.'));
};

export const validate = (rules) => [...rules, runValidation];
