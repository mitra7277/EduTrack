import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Branch from '../src/models/Branch.model.js';

dotenv.config();

const defaultBranches = [
  { name: 'CSE', fullName: 'Computer Science & Engineering', description: 'Covers algorithms, software, and systems.' },
  { name: 'IT', fullName: 'Information Technology', description: 'Focuses on IT infrastructure and applications.' },
  { name: 'ECE', fullName: 'Electronics & Communication Engineering', description: 'Covers circuits, signals, and communication.' },
  { name: 'ME', fullName: 'Mechanical Engineering', description: 'Covers mechanics, thermodynamics, and manufacturing.' },
  { name: 'CE', fullName: 'Civil Engineering', description: 'Covers structures, construction, and infrastructure.' },
  { name: 'EE', fullName: 'Electrical Engineering', description: 'Covers power systems, machines, and electronics.' },
];

async function seedBranches() {
  await mongoose.connect(process.env.MONGO_URI);
  for (const b of defaultBranches) {
    await Branch.updateOne({ name: b.name }, { $setOnInsert: b }, { upsert: true });
  }
  console.log('Default branches seeded.');
  await mongoose.disconnect();
}

seedBranches().catch(console.error);
