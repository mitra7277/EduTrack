# Local configuration

Copy backend/.env.example to backend/.env and supply a fresh, randomly generated JWT_SECRET. Point MONGO_URI at your own local development database. Set EMAIL_USER and EMAIL_PASSWORD only if testing email delivery. Use separate, private values for ADMIN_EMAIL and ADMIN_PASSWORD when using the local administrator setup script.

Run npm ci in the backend and frontend directories. Run npm run dev in each directory. To add a teacher, supply a unique initial password of at least 12 characters in the creation form.

The optional demo seed script replaces data. Use it only with an empty, disposable development database. Set DEMO_TEACHER_PASSWORD to a unique test value and set ALLOW_DEMO_RESET to yes for that command only. Never use a shared or live database for sample data.
