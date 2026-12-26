# EduTrack

Full-stack academic records application for attendance, exam results, student analytics and report generation.

EduTrack brings attendance and exam results into the same application so teachers can review a student’s progress and generate reports without combining separate spreadsheets.

## How it works

- React forms collect student, attendance and result data.
- Express routes apply authentication and role checks before controller logic.
- Mongoose models persist records in MongoDB. Reporting and analytics have dedicated controllers.

```mermaid
flowchart TD
    F[React dashboard] --> A[Express routes]
    A --> M[Authentication and roles]
    M --> C[Controllers]
    C <--> D[(MongoDB)]
    C --> R[Reports and analytics]
```

## Run locally

Use Node.js 22 and a local MongoDB instance. Follow [local setup](LOCAL_SETUP.md) to prepare `backend/.env` from the example. Set a local `MONGO_URI`, a fresh private `JWT_SECRET` and the frontend origin in `CLIENT_URL`. From the repository root, open two terminals.

**API**

```sh
cd backend
npm ci
npm run dev
```

**Dashboard**

```sh
cd frontend
npm ci
npm run dev
```

Use the Vite URL printed in the terminal and the API on port 5000. Use synthetic records in a disposable database. The demo reset script is unnecessary for startup.

## Verify the result

Check `GET /health` on the API, run `node --test backend/test/token.test.js` from the root and `npm run build` from the frontend. The token test checks required configuration, role claims and expiry without touching MongoDB.

## Code guide

Inspect [authentication](backend/src/middlewares/rbacMiddleware.js), [attendance](backend/src/controllers/attendance.controller.js), [analytics](backend/src/controllers/analytics.controller.js) and [reports](backend/src/controllers/report.controller.js).

## Scope

Email delivery and database-backed user flows need separate integration checks. The local token test and frontend build do not exercise those services.
