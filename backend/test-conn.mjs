import { config } from 'dotenv';
config();
import mongoose from 'mongoose';

const srvUri    = process.env.MONGO_URI_SRV;
const directUri = process.env.MONGO_URI;

console.log('=== EduTrack MongoDB Connection Test ===');
console.log('Current IP needs to be whitelisted in Atlas Network Access');
console.log('');

async function tryConnect(uri, label) {
  console.log(`Testing ${label} connection...`);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000, connectTimeoutMS: 15000 });
    console.log(`✅ ${label} SUCCESS`);
    console.log(`   Host: ${mongoose.connection.host}`);
    console.log(`   DB  : ${mongoose.connection.name}`);
    await mongoose.disconnect();
    return true;
  } catch (e) {
    console.error(`❌ ${label} FAILED: ${e.message}`);
    try { await mongoose.disconnect(); } catch(_) {}
    return false;
  }
}

if (srvUri && srvUri !== directUri) {
  const ok = await tryConnect(srvUri, 'SRV (mongodb+srv://)');
  if (!ok) {
    console.log('');
    await tryConnect(directUri, 'Direct (mongodb://)');
  }
} else {
  await tryConnect(directUri, 'Direct (mongodb://)');
}
