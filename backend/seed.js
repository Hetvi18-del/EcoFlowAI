/**
 * EcoFlow AI — Database Seed Script
 * Creates demo accounts + sample data for testing
 * Run: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./src/models/User.model');
const Dustbin = require('./src/models/Dustbin.model');
const Vehicle = require('./src/models/Vehicle.model');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecoflow_ai';

const DEMO_ACCOUNTS = [
  {
    name: 'Citizen Demo',
    email: 'citizen@demo.com',
    phone: '9876543210',
    password: 'demo1234',
    role: 'citizen',
    ward: 'Ward 1 - Maninagar',
    isEmailVerified: true,
    rewardPoints: 150,
    carbonSaved: 12.5,
  },
  {
    name: 'Worker Demo',
    email: 'worker@demo.com',
    phone: '9876543211',
    password: 'demo1234',
    role: 'worker',
    ward: 'Ward 1 - Maninagar',
    isEmailVerified: true,
  },
  {
    name: 'Driver Demo',
    email: 'driver@demo.com',
    phone: '9876543212',
    password: 'demo1234',
    role: 'driver',
    ward: 'Ward 2 - Nikol',
    isEmailVerified: true,
  },
  {
    name: 'Admin Demo',
    email: 'admin@demo.com',
    phone: '9876543213',
    password: 'demo1234',
    role: 'admin',
    ward: 'Ward 1 - Maninagar',
    isEmailVerified: true,
  },
];

// Sample dustbins around Ahmedabad
const SAMPLE_DUSTBINS = [
  { binId: 'BIN-001', type: 'dry', currentFillLevel: 45, status: 'normal', location: { address: 'Maninagar Circle', ward: 'Ward 1 - Maninagar', coordinates: { lat: 22.9977, lng: 72.6046 } } },
  { binId: 'BIN-002', type: 'wet', currentFillLevel: 82, status: 'near_full', location: { address: 'Nikol Char Rasta', ward: 'Ward 2 - Nikol', coordinates: { lat: 23.0468, lng: 72.6518 } } },
  { binId: 'BIN-003', type: 'dry', currentFillLevel: 95, status: 'overflow', location: { address: 'Vastral Road', ward: 'Ward 3 - Vastral', coordinates: { lat: 23.0263, lng: 72.6756 } } },
  { binId: 'BIN-004', type: 'wet', currentFillLevel: 30, status: 'normal', location: { address: 'Naroda Industrial Area', ward: 'Ward 4 - Naroda', coordinates: { lat: 23.0845, lng: 72.6636 } } },
  { binId: 'BIN-005', type: 'hazardous', currentFillLevel: 60, status: 'normal', location: { address: 'Chandkheda Bus Stand', ward: 'Ward 5 - Chandkheda', coordinates: { lat: 23.1051, lng: 72.5862 } } },
  { binId: 'BIN-006', type: 'dry', currentFillLevel: 75, status: 'near_full', location: { address: 'Ghatlodia Market', ward: 'Ward 6 - Ghatlodia', coordinates: { lat: 23.0726, lng: 72.5521 } } },
  { binId: 'BIN-007', type: 'wet', currentFillLevel: 20, status: 'normal', location: { address: 'Bopal Circle', ward: 'Ward 7 - Bopal', coordinates: { lat: 23.0261, lng: 72.4694 } } },
  { binId: 'BIN-008', type: 'dry', currentFillLevel: 88, status: 'overflow', location: { address: 'Vejalpur Cross Road', ward: 'Ward 8 - Vejalpur', coordinates: { lat: 23.0042, lng: 72.5221 } } },
];

// Sample vehicles
const SAMPLE_VEHICLES = [
  {
    vehicleNumber: 'GJ-01-AB-1234',
    vehicleType: 'garbage_truck',
    capacity: 5000,
    fuelLevel: 75,
    status: 'available',
    currentLoad: 0,
    assignedWards: ['Ward 1 - Maninagar', 'Ward 2 - Nikol'],
    currentLocation: { address: 'AMC Depot, Maninagar', coordinates: { lat: 22.9977, lng: 72.6046 }, updatedAt: new Date() },
  },
  {
    vehicleNumber: 'GJ-01-CD-5678',
    vehicleType: 'compactor',
    capacity: 8000,
    fuelLevel: 55,
    status: 'on_route',
    currentLoad: 2000,
    assignedWards: ['Ward 3 - Vastral', 'Ward 4 - Naroda'],
    currentLocation: { address: 'Vastral Road', coordinates: { lat: 23.0263, lng: 72.6756 }, updatedAt: new Date() },
  },
  {
    vehicleNumber: 'GJ-01-EF-9012',
    vehicleType: 'mini_truck',
    capacity: 2000,
    fuelLevel: 90,
    status: 'available',
    currentLoad: 0,
    assignedWards: ['Ward 5 - Chandkheda', 'Ward 6 - Ghatlodia'],
    currentLocation: { address: 'AMC Depot North', coordinates: { lat: 23.1051, lng: 72.5862 }, updatedAt: new Date() },
  },
];

const seed = async () => {
  try {
    console.log('🌱 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // ── Users ──────────────────────────────────────────────────────────────────
    console.log('\n👥 Seeding demo accounts...');
    for (const account of DEMO_ACCOUNTS) {
      const existing = await User.findOne({ email: account.email });
      if (existing) {
        console.log(`  ⚠️  ${account.role} (${account.email}) already exists — skipping`);
        continue;
      }
      await User.create(account);
      console.log(`  ✅ Created ${account.role}: ${account.email} / demo1234`);
    }

    // ── Dustbins ───────────────────────────────────────────────────────────────
    console.log('\n🗑️  Seeding dustbins...');
    for (const bin of SAMPLE_DUSTBINS) {
      const existing = await Dustbin.findOne({ binId: bin.binId });
      if (existing) {
        console.log(`  ⚠️  Bin ${bin.binId} already exists — skipping`);
        continue;
      }
      await Dustbin.create(bin);
      console.log(`  ✅ Created bin ${bin.binId} (${bin.location.ward}) — ${bin.currentFillLevel}% full [${bin.status}]`);
    }

    // ── Vehicles ───────────────────────────────────────────────────────────────
    console.log('\n🚛 Seeding vehicles...');
    for (const vehicle of SAMPLE_VEHICLES) {
      const existing = await Vehicle.findOne({ vehicleNumber: vehicle.vehicleNumber });
      if (existing) {
        console.log(`  ⚠️  Vehicle ${vehicle.vehicleNumber} already exists — skipping`);
        continue;
      }
      await Vehicle.create(vehicle);
      console.log(`  ✅ Created vehicle ${vehicle.vehicleNumber} (${vehicle.vehicleType}) — ${vehicle.status}`);
    }

    console.log('\n🎉 Seeding complete!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 Demo Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    DEMO_ACCOUNTS.forEach((a) => {
      console.log(`  ${a.role.padEnd(10)} → ${a.email} / demo1234`);
    });
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
};

seed();
