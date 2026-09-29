import app from './app.js';
import config from './config/index.js';
import connectDB from './config/db.js';
import { seedCategories, seedAdmin, seedSettings } from './seed.js';

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`RozWork server running on http://0.0.0.0:${config.port} (${config.env})`);
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(
      `\nPort ${config.port} पहले से use हो रहा है — RozWork server या कोई दूसरा app पहले से चल रहा है।`
    );
    console.error(
      'समाधान: पहला server window बंद करें (Ctrl+C), फिर दोबारा start करें।\n'
    );
    process.exit(1);
    return;
  }
  console.error('Server error:', err);
  process.exit(1);
});

const finishStartup = async () => {
  try {
    await seedCategories();
  } catch (err) {
    console.error('Category seed error:', err.message);
  }
  try {
    await seedAdmin();
  } catch (err) {
    console.error('Admin seed error:', err.message);
  }
  try {
    await seedSettings();
  } catch (err) {
    console.error('Settings seed error:', err.message);
  }
};

const connected = await connectDB();

if (connected) {
  await finishStartup();
  console.log('RozWork DB ready — API fully operational.');
} else if (config.env === 'test') {
  server.close();
  process.exit(1);
}

export { server };