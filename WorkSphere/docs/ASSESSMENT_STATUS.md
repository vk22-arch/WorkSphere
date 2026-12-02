# Assessment status — be transparent

This ZIP is an MVP baseline. Status labels below describe what is in this codebase, not a claim of full acceptance.

| Assessment | Current status | Notes |
|---|---|---|
| 01 Frontend architecture | Partial | Next.js App Router dashboard, basic login/projects/tasks UI; role-specific protected layouts and component tests still needed |
| 02 Express core API | Partial | Auth, projects, tasks, activity endpoints; teams, invitations, milestones, comments and pagination still needed |
| 03 PostgreSQL model | Partial | Prisma schema, relations and indexes; add formal migrations and remaining domain tables |
| 04 Auth/RBAC | Partial | Password hashing, JWT access token, organization membership context and basic role restriction; refresh rotation/revocation and full permission matrix missing |
| 05 Python processing | Partial | CSV streaming counter/report endpoint; richer productivity/cycle-time calculations and benchmark missing |
| 06 FastAPI analytics | Partial | Health/readiness, API-key check and summary endpoints; DB integration and full analytics missing |
| 07 Realtime/jobs | Not implemented | Redis container exists; no BullMQ worker, websocket/SSE, retries or dead-letter queue |
| 08 Integrations | Not implemented | No live email, object storage, calendar, payment or verified webhook |
| 09 Docker | Partial | Compose for frontend/API/FastAPI/Postgres/Redis; hardening, non-root images and production profiles need work |
| 10 Git collaboration | Starter only | Git repo can be initialized; create branches, PRs, CODEOWNERS and evidence yourself |
| 11 CI/CD | Starter only | Workflow runs basic tests; no registry publish or deployment/rollback |
| 12 Testing | Partial | Small smoke tests only; add API/DB/E2E/security/concurrency tests |
| 13 API docs | Partial | OpenAPI starter; expand all schemas/examples/security/rate-limit details |
| 14 Deployment | Not implemented | Local Docker only; no domain, HTTPS, backups or monitoring evidence |
| 15 Architecture/incident response | Partial | Architecture notes; drills and root-cause evidence must be performed and recorded |

## Critical known limitations
- Demo login and development secrets are for local use only.
- Token is held in browser component state; this is a teaching shortcut, not a hardened session strategy.
- User-to-organization selection currently uses the first membership; multi-org switching is not implemented.
- No refresh token, revocation table, rate limiting, email verification, invitation acceptance, attachment scanning, or file storage.
- Redis is started but not yet used by an application worker.
- `due_date` analytics currently counts non-DONE rows that have a due date as overdue candidates; it does not compare dates. Extend this before using as a real overdue metric.
- CORS is permissive for local development.
- Do not deploy this configuration to the public internet without security review and hardening.
