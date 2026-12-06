import mongoose from 'mongoose';

const CONNECT_OPTS = {
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  connectTimeoutMS: 30000,
  family: 4, // Force IPv4 — avoids IPv6 SRV resolution failures
};

const connectDB = async () => {
  // Try SRV URI first (works when DNS resolves SRV records).
  // Fall back to direct shard URI when on a network whose DNS
  // cannot resolve mongodb+srv:// SRV records (e.g. corporate/ISP DNS).
  const srvUri    = process.env.MONGO_URI_SRV || process.env.MONGO_URI;
  const directUri = process.env.MONGO_URI;

  // If both env vars point to the same URI, only try once
  const uris = [...new Set([srvUri, directUri].filter(Boolean))];

  let lastError;

  for (const uri of uris) {
    const label = uri.startsWith('mongodb+srv') ? 'SRV' : 'Direct';
    try {
      console.log(`🔄 Trying MongoDB ${label} connection...`);
      await mongoose.connect(uri, CONNECT_OPTS);
      console.log(`✅ MongoDB connected via ${label} URI`);
      console.log(`   Host : ${mongoose.connection.host}`);
      console.log(`   DB   : ${mongoose.connection.name}`);

      mongoose.connection.on('disconnected', () =>
        console.warn('⚠️  MongoDB disconnected. Attempting reconnect...')
      );
      mongoose.connection.on('reconnected', () =>
        console.log('✅ MongoDB reconnected')
      );
      mongoose.connection.on('error', (err) =>
        console.error('❌ MongoDB runtime error:', err.message)
      );

      return; // success — stop trying
    } catch (err) {
      console.warn(`⚠️  ${label} connection failed: ${err.message}`);
      lastError = err;
      // Make sure mongoose is fully disconnected before retrying
      try { await mongoose.disconnect(); } catch (_) {}
    }
  }

  console.error('❌ All MongoDB connection attempts failed.');
  console.error(`   Last error: ${lastError?.message}`);
  console.error('   Fix checklist:');
  console.error('   1. Atlas → Network Access → add 0.0.0.0/0');
  console.error('   2. Atlas → Database Access → verify user credentials');
  console.error('   3. Check MONGO_URI in backend/.env');
  process.exit(1);
};

export default connectDB;
