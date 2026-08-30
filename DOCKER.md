# Docker Deployment

This repository includes a production-oriented Docker setup for the NestJS + Vue deployment path.

## What it does

- Builds the Vue app from `frontend/AIKanbanBoard-vue`
- Builds the NestJS app from `backend-nest`
- Packages both into a single runtime image
- Serves the Vue SPA from NestJS on the same origin
- Connects to a PostgreSQL database hosted **outside** Docker via `DATABASE_URL`

## Files

- `backend-nest/Dockerfile`
- `docker-compose.yml`
- `.env.docker.example`
- `.dockerignore`

## Environment setup

Create a root `.env` file from the example:

```bash
cp .env.docker.example .env
```

Fill in at least:

- `DATABASE_URL`
- `JWT_SECRET`
- `GEMINI_API_KEY`

## Run with Docker Compose

From the repository root:

```bash
docker compose up --build -d
```

App URL:

```text
http://localhost:5051
```

API base:

```text
http://localhost:5051/api
```

## Stop

```bash
docker compose down
```

## Notes

- No database container is included. The app expects an external PostgreSQL instance.
- Cookies are automatically marked secure in production (when `NODE_ENV=production`).
- If your external database requires SSL, keep that in `DATABASE_URL` (for example `?sslmode=require`).
- The runtime image serves the built frontend using `FRONTEND_DIST_DIR=/app/frontend-dist`.
