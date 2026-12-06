# Database Management Guide

## Current Database Configuration

**Active Database**: `edutrack`  
**Connection String**: See `backend/.env` → `MONGO_URI`

When the backend starts, you'll see:
```
✅ MongoDB connected via SRV URI
   Host : edutrack-cluster.nu1mh7h.mongodb.net
   DB   : edutrack
```

If you see `DB : test`, your `.env` is misconfigured.

---

## Why "test" Database Exists

MongoDB defaults to a database called `test` when no database name is specified in the connection URI. At some point during development, the URI was used without `/edutrack`:

```bash
# ❌ Wrong — creates data in "test" database
mongodb+srv://user:pass@cluster.mongodb.net/?retryWrites=true

# ✅ Correct — uses "edutrack" database
mongodb+srv://user:pass@cluster.mongodb.net/edutrack?retryWrites=true
```

---

## How to Fix Database Confusion

### Option 1: Migrate Data from "test" to "edutrack" (Recommended)

If you have important data in the `test` database:

```bash
cd backend
node src/migrateTestToEdutrack.js
```

This script will:
- Connect to both `test` and `edutrack` databases
- Copy all collections from `test` → `edutrack`
- Skip collections that already exist in `edutrack` (to avoid duplicates)
- Show a summary of what was migrated

After migration:
1. Verify data in MongoDB Atlas → `edutrack` database
2. Delete the `test` database from Atlas (Database → Browse Collections → test → Drop Database)
3. Restart your backend server

### Option 2: Delete "test" Database (If No Important Data)

If the `test` database only has old/test data:

1. Go to MongoDB Atlas → Database → Browse Collections
2. Select the `test` database
3. Click "Drop Database"
4. Confirm deletion

---

## Verify Active Database

### Method 1: Check Server Logs

When you start the backend (`npm run dev`), look for:

```
✅ MongoDB connected via SRV URI
   Host : edutrack-cluster.nu1mh7h.mongodb.net
   DB   : edutrack        ← This should say "edutrack"
```

If it says `test`, your `.env` is wrong.

### Method 2: Check MongoDB Atlas

1. Go to MongoDB Atlas → Database → Browse Collections
2. You should see the `edutrack` database with collections like:
   - `users`
   - `students`
   - `subjects`
   - `results`
   - `attendance`

---

## Prevent Future Confusion

### For New Developers

Always use the `.env.example` as a template:

```bash
cp .env.example .env
# Then edit .env with your actual credentials
```

The `.env.example` now includes `/edutrack` in the URI template.

### For Existing Developers

Double-check your `.env` file:

```env
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/edutrack?retryWrites=true&w=majority
                                                          ^^^^^^^^
                                                          Must include database name
```

---

## Database Naming Convention

- **Production**: `edutrack`
- **Development**: `edutrack` (same database, different Atlas cluster if needed)
- **Testing**: `edutrack-test` (if you need a separate test database)

Never use the default `test` database for anything important.

---

## Troubleshooting

### "I see data in both test and edutrack"

Run the migration script to consolidate:
```bash
node src/migrateTestToEdutrack.js
```

### "My login works in Atlas but not in the app"

Check which database the app is connected to:
```bash
# Start the backend and look for this line:
DB   : edutrack
```

If it says `test`, fix your `.env` file.

### "I accidentally created data in test again"

1. Stop the backend
2. Fix `.env` to include `/edutrack`
3. Run migration script
4. Delete `test` database from Atlas
5. Restart backend

---

## Quick Reference

| Task | Command |
|------|---------|
| Migrate test → edutrack | `node src/migrateTestToEdutrack.js` |
| Check active database | Look for `DB : edutrack` in server logs |
| Verify .env is correct | `cat .env \| grep MONGO_URI` (should include `/edutrack`) |
| Drop test database | Atlas → Database → Browse Collections → test → Drop Database |

---

## Contact

If you're still confused about which database to use, ask the team lead or check the deployment documentation.
