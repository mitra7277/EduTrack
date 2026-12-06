import 'dotenv/config';
import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('❌ MONGO_URI not found in .env');
  process.exit(1);
}

// Extract base URI without database name
const baseUri = MONGO_URI.replace(/\/[^/?]+\?/, '/?');

const connectToDb = async (dbName) => {
  const uri = baseUri.replace('/?', `/${dbName}?`);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 45000,
  });
  console.log(`✅ Connected to database: ${mongoose.connection.name}`);
};

const migrate = async () => {
  try {
    console.log('🔄 Starting migration from "test" to "edutrack"...\n');

    // Connect to test database
    await connectToDb('test');
    const testDb = mongoose.connection.db;

    // Get all collections in test database
    const collections = await testDb.listCollections().toArray();
    console.log(`📦 Found ${collections.length} collections in "test" database:`);
    collections.forEach((col) => console.log(`   - ${col.name}`));

    if (collections.length === 0) {
      console.log('\n✅ No data in "test" database. Nothing to migrate.');
      process.exit(0);
    }

    // Disconnect and connect to edutrack
    await mongoose.disconnect();
    await connectToDb('edutrack');
    const edutrackDb = mongoose.connection.db;

    // Migrate each collection
    for (const col of collections) {
      const collectionName = col.name;
      console.log(`\n🔄 Migrating collection: ${collectionName}`);

      const testCollection = testDb.collection(collectionName);
      const edutrackCollection = edutrackDb.collection(collectionName);

      const docs = await testCollection.find({}).toArray();
      console.log(`   Found ${docs.length} documents`);

      if (docs.length === 0) {
        console.log(`   ⏭️  Skipping empty collection`);
        continue;
      }

      // Check if collection already exists in edutrack
      const existingCount = await edutrackCollection.countDocuments();
      if (existingCount > 0) {
        console.log(`   ⚠️  Collection already has ${existingCount} documents in edutrack`);
        console.log(`   ⏭️  Skipping to avoid duplicates (delete manually if needed)`);
        continue;
      }

      // Insert documents
      await edutrackCollection.insertMany(docs);
      console.log(`   ✅ Migrated ${docs.length} documents`);
    }

    console.log('\n✅ Migration complete!');
    console.log('\n📋 Next steps:');
    console.log('   1. Verify data in MongoDB Atlas → edutrack database');
    console.log('   2. If everything looks good, delete the "test" database from Atlas');
    console.log('   3. Restart your backend server');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

migrate();
