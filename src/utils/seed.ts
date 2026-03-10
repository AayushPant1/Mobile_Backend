import mongoose from 'mongoose';
import { config } from '../config';
import { User } from '../models/user.model';
import { UserRole } from '../types';

const seed = async () => {
  await mongoose.connect(config.mongo.uri);
  console.log('Connected to MongoDB');

  const existing = await User.findOne({ email: 'admin@bartalab.com' });
  if (existing) {
    console.log('Admin already exists. Email: admin@bartalab.com');
    process.exit(0);
  }

  await User.create({
    username: 'bartalab_admin',
    email: 'admin@bartalab.com',
    password: 'Admin@123',
    role: UserRole.ADMIN,
    isVerified: true,
    bio: 'Bartalab Administrator',
  });

  console.log('✅ Admin seeded!');
  console.log('   Email:    admin@bartalab.com');
  console.log('   Password: Admin@123');
  console.log('   ⚠️  Change password after first login!');
  process.exit(0);
};

seed().catch((e) => { console.error(e); process.exit(1); });