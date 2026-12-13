import dns from 'node:dns';
import mongoose from 'mongoose';
import config from './index.js';
import { assertRemoteMongoUri } from './mongoUri.js';

mongoose.set('bufferCommands', false);

let listenersRegistered = false;
const maskUri = (uri = '') => uri.replace(/\/\/([^:@/]+):([^@/]+)@/, '//$1:***@');

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(`[DB] MongoDB Atlas connected: ${mongoose.connection.host}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] MongoDB connection error: ${err.message}`);
  });
};

const connectDB = async () => {
  registerConnectionListeners();

  if (config.mongoDnsServers.length > 0) {
    try {
      dns.setServers(config.mongoDnsServers);
      console.log(`[DB] Using custom DNS servers: ${config.mongoDnsServers.join(', ')}`);
    } catch (err) {
      console.error(`[DB] Invalid MONGO_DNS_SERVERS: ${err.message}`);
      return false;
    }
  }

  let uri;
  try {
    uri = assertRemoteMongoUri(config.mongodbUri);
  } catch (err) {
    console.error(`[DB] ${err.message}`);
    console.error('[DB] Set MONGO_URI to a remote MongoDB Atlas URI in server/.env or the environment.');
    return false;
  }

  const maxAttempts = config.env === 'test' ? 1 : 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        retryWrites: true,
        retryReads: true,
      });
      await mongoose.connection.db.admin().command({ ping: 1 });
      console.log(`[DB] MongoDB Atlas ready: ${mongoose.connection.host}/${mongoose.connection.db.databaseName}`);
      console.log(`[DB] URI: ${maskUri(uri)}`);
      return true;
    } catch (err) {
      console.error(`[DB] Atlas connection attempt ${attempt}/${maxAttempts} failed: ${err.message}`);
      if (attempt < maxAttempts) {
        const backoffMs = 3000 * attempt;
        console.log(`[DB] Retrying in ${backoffMs / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
  }

  console.error('[DB] Could not connect to MongoDB Atlas. Check MONGO_URI, Atlas IP allowlist, and network/DNS.');
  return false;
};

export default connectDB;
