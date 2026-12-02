# Database notes

The authoritative schema is `backend/prisma/schema.prisma`.
The MVP models organizations, users, memberships, projects, tasks and activity events.
Tenant ownership is enforced by joining through `Project.organizationId` in API queries.
For a production submission, add formal versioned migrations, additional constraints,
invitation records, milestones, comments, attachments metadata, audit retention policy,
and integration tests proving cross-tenant reads/writes are denied.
