SSMS (Smart Student Management System)

Quick setup and run

Prereqs:
- Node.js >= 18
- MySQL database

Backend

1. Configure environment variables (create `.env` in `backend/`) with DB credentials and PORT if needed.

2. Install and initialize DB

```powershell
cd backend
npm install
node init-db.js
```

3. Start backend (development)

```powershell
npm run dev
# or
npm start
```

Frontend

1. Install and run frontend

```powershell
cd frontend
npm install
npm start
```

Notes & improvements done
- Improved backend input validation to avoid blocking valid input and rely on parameterized queries.
- Audit logging now records after response finishes (safer for streaming responses).
- Security headers adjusted to set HSTS only on secure connections and a safer default CSP.

Next recommended steps
- Add unit/integration tests and CI.
- Run `npm audit` in `backend` and `frontend` and update vulnerable deps.
- Persist audit logs to a database table instead of console.

