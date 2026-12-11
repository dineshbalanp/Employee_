const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const Employee = require('../models/Employee');

async function seedAdmin() {
  await connectDB(env.mongodbUri);

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@company.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  const existing = await Employee.findOne({ email: adminEmail });
  if (existing) {
    console.log(`Admin account already exists: ${adminEmail}`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await Employee.create({
    employeeId: 'ADM001',
    name: 'HR Onboarding Admin',
    email: adminEmail,
    department: 'Human Resources',
    designation: 'Onboarding Administrator',
    joiningDate: new Date(),
    role: 'ADMIN',
    passwordHash,
    onboardingStatus: 'COMPLETED',
  });

  console.log(`Seeded admin account: ${adminEmail} (password: ${adminPassword})`);
  await mongoose.disconnect();
}

if (require.main === module) {
  seedAdmin().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
}

module.exports = { seedAdmin };
