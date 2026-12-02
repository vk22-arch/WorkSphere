# Architecture

```mermaid
flowchart LR
  Browser[Next.js UI] -->|HTTPS / REST| API[Express API]
  API --> DB[(PostgreSQL)]
  API -. future jobs .-> Redis[(Redis)]
  Browser -->|CSV/API key in local demo| Analytics[FastAPI Analytics]
  Analytics -->|summary response| Browser
```

Express owns identity, organization membership, projects, tasks and activity records.
PostgreSQL is the system of record. FastAPI owns stateless analytics/report processing.
Redis is provisioned for future asynchronous jobs but is not currently wired to a worker.
