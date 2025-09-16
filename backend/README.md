# EasyParcel Express - Backend

Quick start:
1. Copy .env.example to .env and set DATABASE_URL (Supabase Postgres) and ADMIN_TOKEN.
2. npm install
3. npm run dev (requires nodemon) or npm start
4. API endpoints:
   - GET /api/health
   - POST /api/users
   - POST /api/parcels
   - GET /api/parcels/:code
   - POST /api/parcels/:code/events  (requires header x-admin-token)
