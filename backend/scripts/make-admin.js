// Promote an existing account to admin:  npm run make-admin -- someone@example.com
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/user.model.js';

dotenv.config({ quiet: true });

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-admin -- <email>');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
const user = await User.findOneAndUpdate({ email }, { role: 'admin', isActive: true }, { new: true });
console.log(user ? `${user.name} <${user.email}> is now an admin.` : `No user found with email ${email}`);
await mongoose.disconnect();
process.exit(user ? 0 : 1);
