import mongoose from 'mongoose';
import config from './index.js';

const connectDB = async () => {
  const uri = config.mongodbUri;
  if (!uri || uri.includes('<') || uri.trim() === '') {
    console.error('MONGODB_URI missing or still a placeholder — set it in server/.env');
    return false;
  }

  const tryConnect = () =>
    mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
    });

  if (config.env === 'test') {
    try {
      await tryConnect();
      return true;
    } catch (err) {
      console.error('MongoDB connection failed:', err.message);
      return false;
    }
  }

  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    attempt += 1;
    try {
      await tryConnect();
      await mongoose.connection.db.admin().command({ ping: 1 });
      console.log(`MongoDB Connected: ${mongoose.connection.host}`);
      console.log(`Database: ${mongoose.connection.db.databaseName}`);
      return true;
    } catch (err) {
      const backoff = Math.min(30000, 3000 * attempt);
      const reason = String(err.message || err).split('\n')[0];
      console.error(
        `MongoDB connection attempt ${attempt} failed (${reason}). Retrying in ${Math.round(backoff / 1000)}s…`
      );
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
};

export default connectDB;