import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import config from '../config/index.js';

export const generateToken = (userId) =>
  jwt.sign({ id: String(userId) }, config.jwtSecret, { expiresIn: '7d' });

export const generateResetToken = () => crypto.randomBytes(32).toString('hex');

const tokenService = { generateToken, generateResetToken };

export default tokenService;