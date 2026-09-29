import { validationResult } from 'express-validator';

export const runValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const first = errors.array()[0];
  const err = new Error(first.msg);
  err.statusCode = 422;
  return next(err);
};

export const validate = (rules) => [...rules, runValidation];