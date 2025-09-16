# EasyParcel Express - Full Project

This ZIP contains both backend and frontend in one folder.

## Structure
- backend/   Node.js + Express + Sequelize (works with Supabase/Postgres or local SQLite)
- frontend/  Vite + React SPA (Track, Book, Admin pages)

## Quick local run
Backend:
  cd backend
  copy .env.example to .env and fill DATABASE_URL and ADMIN_TOKEN
  npm install
  npm run dev

Frontend:
  cd frontend
  npm install
  npm run dev
  open http://localhost:5173

Backend endpoints:
  GET /api/health
  POST /api/users
  POST /api/parcels
  GET /api/parcels/:code
  POST /api/parcels/:code/events  (requires header x-admin-token)
