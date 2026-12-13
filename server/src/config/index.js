import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const rootDir = path.resolve(serverDir, '..');

const explicitMongoUri = process.env.MONGO_URI;
const explicitMongoDbUri = process.env.MONGODB_URI;

for (const envPath of [path.join(serverDir, '.env'), path.join(rootDir, '.env')]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const isUsableUri = (value) => Boolean(value && value.trim() && !value.includes('<'));
const mongodbUri =
  [explicitMongoUri, explicitMongoDbUri, process.env.MONGO_URI, process.env.MONGODB_URI].find(
    isUsableUri
  ) ||
  process.env.MONGO_URI ||
  process.env.MONGODB_URI;

const env = process.env.NODE_ENV || 'development';
const isProduction = env === 'production';

// Never fall back to a public secret in production. A predictable JWT secret
// lets anyone forge authentication tokens.
const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : 'rozwork-dev-only-insecure-secret');
if (!jwtSecret) {
  throw new Error(
    'JWT_SECRET is required in production. Set a long random value (e.g. `openssl rand -hex 32`).'
  );
}

// CLIENT_URL may contain one or more comma-separated origins so development and
// production front-ends can both be allowed.
const clientUrls = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

const config = {
  env,
  isProduction,
  port: parseInt(process.env.PORT, 10) || 5000,
  mongodbUri,
  mongoDnsServers: (process.env.MONGO_DNS_SERVERS || '')
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean),
  jwtSecret,
  clientUrl: clientUrls[0],
  clientUrls,
  adminEmail: process.env.ADMIN_EMAIL || 'admin@rozwork.in',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  adminName: process.env.ADMIN_NAME || 'RozWork Admin',
  adminMobile: process.env.ADMIN_MOBILE || '',
  seedDemo: process.env.SEED_DEMO === 'true',
};

export default config;
