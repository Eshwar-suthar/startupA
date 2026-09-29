import { pathToFileURL } from 'url';
import connectDB from './config/db.js';
import config from './config/index.js';
import Category from './models/Category.js';
import User from './models/User.js';
import Wallet from './models/Wallet.js';
import Job from './models/Job.js';
import { getPlatformSettings } from './models/Settings.js';
import walletService from './services/walletService.js';

export const BASE_CATEGORIES = [
  { name: 'Labour', icon: '🔧', slug: 'labour', sortOrder: 1 },
  { name: 'Plumber', icon: '🚰', slug: 'plumber', sortOrder: 2 },
  { name: 'Electrician', icon: '⚡', slug: 'electrician', sortOrder: 3 },
  { name: 'Mechanic', icon: '🔩', slug: 'mechanic', sortOrder: 4 },
  { name: 'Carpenter', icon: '🪚', slug: 'carpenter', sortOrder: 5 },
  { name: 'Driver', icon: '🚗', slug: 'driver', sortOrder: 6 },
  { name: 'Farming', icon: '🌾', slug: 'farming', sortOrder: 7 },
  { name: 'Painter', icon: '🎨', slug: 'painter', sortOrder: 8 },
  { name: 'Construction', icon: '🏗️', slug: 'construction', sortOrder: 9 },
  { name: 'Helper', icon: '🤝', slug: 'helper', sortOrder: 10 },
];

export const seedSettings = async () => {
  const settings = await getPlatformSettings();
  console.log('Platform settings ready.');
  return settings;
};

export const seedCategories = async () => {
  const count = await Category.countDocuments();
  if (count > 0) {
    console.log(`Categories already seeded (${count} found). Skipping.`);
    return;
  }
  await Category.insertMany(BASE_CATEGORIES);
  console.log(`Seeded ${BASE_CATEGORIES.length} base categories.`);
};

export const seedAdmin = async () => {
  if (!config.adminPassword) {
    console.log('Admin user not seeded (ADMIN_PASSWORD not set) — see .env.example');
    return;
  }

  const exists = await User.findOne({ email: config.adminEmail.toLowerCase() });
  if (exists) {
    console.log(`Admin already exists (${config.adminEmail}). Skipping.`);
    return;
  }

  const admin = await User.create({
    name: config.adminName,
    email: config.adminEmail.toLowerCase(),
    mobile: config.adminMobile || `admin-${Date.now()}`.slice(0, 14),
    password: config.adminPassword,
    role: 'admin',
    status: 'active',
    verified: true,
  });
  await Wallet.create({ user: admin._id });
  console.log(`Admin user created (${config.adminEmail}).`);
};

export const seedDemo = async () => {
  if (!config.seedDemo) {
    console.log('SEED_DEMO is not enabled. Skipping demo data.');
    return;
  }

  if (await User.countDocuments({ role: { $ne: 'admin' } }) > 0) {
    console.log('Users already exist. Skipping demo users.');
    return;
  }
  if ((await Job.countDocuments()) > 0) {
    console.log('Jobs already exist. Skipping demo jobs.');
    return;
  }

  await seedCategories();

  const workerData = [
    {
      name: 'Ramesh Kumar',
      email: 'ramesh@demo.in',
      mobile: '9800000001',
      password: 'demo1234',
      role: 'worker',
      village: 'Devli',
      city: 'Kota',
      district: 'Kota',
      skills: ['Electrician', 'Plumber'],
      experience: '5 वर्ष',
      availability: 'available',
      bio: 'प्रवीण इलेक्ट्रीशियन, घर और दुकान की वायरिंग का अनुभव।',
    },
    {
      name: 'Suresh Yadav',
      email: 'suresh@demo.in',
      mobile: '9800000002',
      password: 'demo1234',
      role: 'worker',
      village: 'Malanpur',
      city: 'Jaipur',
      district: 'Jaipur',
      skills: ['Labour', 'Construction'],
      experience: '3 वर्ष',
      availability: 'available',
      bio: 'निर्माण कार्य का अनुभवी मज़दूर, टीम के साथ काम करता हूँ।',
    },
    {
      name: 'Mohit Verma',
      email: 'mohit@demo.in',
      mobile: '9800000003',
      password: 'demo1234',
      role: 'worker',
      village: 'Bhamori',
      city: 'Indore',
      district: 'Indore',
      skills: ['Carpenter', 'Painter'],
      experience: '4 वर्ष',
      availability: 'busy',
      bio: 'बढ़ई और पेंटर, फर्नीचर व घर की सजावट का काम।',
    },
  ];

  const workers = [];
  for (const data of workerData) {
    workers.push(await User.create(data));
  }

  const employer = await User.create({
    name: 'Anita Sharma',
    email: 'anita@demo.in',
    mobile: '9800000004',
    password: 'demo1234',
    role: 'employer',
    village: 'Sector 14',
    city: 'Kota',
    district: 'Kota',
    bio: 'घर की साज-सज्जा और मरम्मत के कामों के लिए श्रमिक खोजती हूँ।',
  });

  await Wallet.insertMany([...workers, employer].map((u) => ({ user: u._id })));

  for (const u of [...workers, employer]) {
    await walletService.credit(u._id, 50, {
      type: 'BONUS',
      description: 'रजिस्टर बोनस — 50 Coins',
      refType: 'user',
      refId: u._id,
      uniqueKey: `demo-bonus-${String(u._id)}`,
    });
  }

  const categoryMap = await Category.find().lean();
  const bySlug = new Map(categoryMap.map((c) => [c.slug, c._id]));

  const jobs = [
    {
      title: 'घर की वायरिंग का काम',
      description: '2 कमरे की वायरिंग बदलनी है, मटेरियल उपलब्ध है।',
      employer: employer._id,
      category: bySlug.get('electrician'),
      price: 2500,
      location: 'Kota',
      skill: 'Electrician',
      startTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      status: 'approved',
    },
    {
      title: 'दीवार पेंटिंग',
      description: '3 कमरे और हॉल की पेंटिंग करनी है।',
      employer: employer._id,
      category: bySlug.get('painter'),
      price: 4000,
      location: 'Kota',
      skill: 'Painter',
      startTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: 'approved',
    },
    {
      title: 'किचन सिंक प्लंबिंग',
      description: 'किचन में सिंक और नल की प्लंबिंग चाहिए।',
      employer: employer._id,
      category: bySlug.get('plumber'),
      price: 800,
      location: 'Kota',
      skill: 'Plumber',
      startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      status: 'approved',
    },
  ];

  await Job.insertMany(jobs);
  console.log('Demo data seeded (workers, employer, jobs).');
};

const main = async () => {
  const connected = await connectDB();
  if (!connected) {
    process.exit(1);
  }
  await seedCategories();
  await seedSettings();
  await seedAdmin();
  await seedDemo();
  console.log('Seed run complete.');
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}