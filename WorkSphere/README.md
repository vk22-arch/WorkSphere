# WorkSphere — runnable learning MVP

A monorepo starter for the WorkSphere assessment. It implements a practical core:
- Next.js dashboard UI
- Express REST API with JWT authentication
- PostgreSQL + Prisma data model
- Organization-scoped projects and tasks
- Task optimistic concurrency (`version`) to reject stale updates
- Activity history for task changes
- FastAPI CSV analytics endpoint
- Redis service included in Docker Compose for future queue work
- Docker Compose, GitHub Actions starter, OpenAPI starter and architecture notes

## Important scope statement
This is a **learning MVP**, not a production-complete submission for all 15 assessment areas. Refresh-token rotation/revocation, full invitation workflows, file storage, email/calendar/payment integrations, real-time delivery, retry-safe workers/dead-letter queues, comprehensive test suites, production hosting/HTTPS/backups/monitoring, and incident-drill evidence are not fully implemented. Do not claim those features are complete. Extend and test the project before submitting it.

## Requirements
- Docker Desktop (recommended) OR Node.js 20+, Python 3.11+, PostgreSQL 16
- Git
- VS Code

## Fastest run (Docker)
1. Extract the ZIP.
2. Open the `WorkSphere` folder in VS Code.
3. Copy `.env.example` to `.env`.
4. From the project root, run:

   ```bash
   docker compose up --build
   ```

5. Open:
   - Frontend: http://localhost:3000
   - Express API health: http://localhost:4000/health
   - FastAPI docs: http://localhost:8000/docs
   - Express OpenAPI file: `docs/openapi.yaml`

On first start, the API runs `prisma db push` to create the local schema. The database is seeded with a demo organization/user/project/task.

Demo login:
- Email: `owner@worksphere.local`
- Password: `ChangeMe123!`

Change these credentials and JWT secrets before any shared or deployed use. This demo account is for local learning only.

## Run without Docker

### 1) PostgreSQL
Create a database named `worksphere` and set `DATABASE_URL` in `backend/.env`:
`postgresql://postgres:postgres@localhost:5432/worksphere?schema=public`

### 2) Express API
```bash
cd backend
npm install
copy .env.example .env
npx prisma db push
npm run seed
npm run dev
```
PowerShell uses `copy`; on macOS/Linux use `cp`.

### 3) Frontend
In another terminal:
```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

### 4) Python analytics
In another terminal:
```bash
cd analytics-service
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Useful API endpoints
- `GET /health`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/me` (Bearer token)
- `GET/POST /api/v1/projects` (Bearer token)
- `GET/POST /api/v1/tasks` (Bearer token)
- `PATCH /api/v1/tasks/:id` (send current `version`; stale version returns HTTP 409)
- `GET /api/v1/activity` (Bearer token)
- `POST /api/v1/analytics/csv` on FastAPI (multipart CSV upload)

## Example API login (PowerShell)
```powershell
$body = @{ email = "owner@worksphere.local"; password = "ChangeMe123!" } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/v1/auth/login -ContentType "application/json" -Body $body
$token = $login.accessToken
Invoke-RestMethod -Uri http://localhost:4000/api/v1/projects -Headers @{ Authorization = "Bearer $token" }
```

## Tests and checks
```bash
cd backend
npm test
```
```bash
cd analytics-service
pip install -r requirements.txt
pytest
```
The included tests are smoke-level examples, not full acceptance coverage. Add tenant-isolation, authorization, race-condition, invalid-input, and failure-path tests.

## Project layout
- `frontend/` Next.js UI
- `backend/` Express API, Prisma schema and seed
- `analytics-service/` FastAPI streaming CSV metrics
- `database/` SQL notes
- `docs/` architecture, ER model and OpenAPI
- `infrastructure/` reverse-proxy example
- `.github/workflows/` CI starter

## Before assessment submission
1. Read `docs/ASSESSMENT_STATUS.md`.
2. Run the app and tests yourself.
3. Add missing features and tests; don't claim mocks/stubs are production integrations.
4. Make meaningful Git commits and push to your own repository.
5. Capture genuine screenshots/test output and arrange deployment if required.
6. Be ready to explain authentication, tenant filtering, optimistic concurrency, schema design, and Python streaming.
