# 06 · One Docker image, deployed on Render with Neon PostgreSQL

## What changed

| File | Purpose |
| --- | --- |
| `Dockerfile` | Multi-stage build: Angular → Spring Boot JAR (with the frontend inside) → small JRE image. |
| `.dockerignore` | Keeps `node_modules`, `target`, `.git` and `.env` out of the build context. |
| `render.yaml` | Render *Blueprint*: describes the web service as code. |
| `.gitignore` | Ignores `src/main/resources/static/`, which is only filled during the build. |

## Architecture in production

```text
Browser ──HTTPS──▶ Render web service (Docker, free plan)
                    └─ Spring Boot JAR
                        ├─ /            → Angular files from classpath:/static
                        ├─ /api/...     → ExpenseController
                        └─ /actuator/health
                              │ JDBC + TLS (sslmode=require)
                              ▼
                    Neon PostgreSQL (free plan)
```

**Why one service instead of separate frontend and backend hosts?** The Angular
app calls relative URLs such as `/api/expenses`. When the same server delivers
both the HTML and the API, the browser sees one origin, so there is no CORS
configuration, no API URL to configure per environment, and only one thing to
deploy. In development the Angular dev server's proxy (`src/proxy.conf.json`)
recreates the same situation.

**Why Neon instead of Render's own database?** Render's free PostgreSQL is
deleted 30 days after creation; Neon's free plan does not expire, so the demo
link keeps working.

## How the Dockerfile works

1. **Stage `frontend`** (`node:24-alpine`): `npm ci` installs exactly the versions
   in `package-lock.json`; `npm run build` writes optimised files to
   `dist/frontend/browser`. `package.json` is copied before the source code so
   Docker can cache the `npm ci` layer when only source files change.
2. **Stage `backend`** (`maven:3.9-eclipse-temurin-21`): downloads dependencies
   (also cached), copies the Angular output into `src/main/resources/static/`
   and runs `mvn package`. Spring Boot automatically serves files in
   `classpath:/static`, and `/` returns `index.html`.
3. **Runtime stage** (`eclipse-temurin:21-jre-alpine`): only a JRE and the JAR,
   running as a non-root user. Node, Maven and the source code are not in the
   final image. `-XX:MaxRAMPercentage=75` keeps the JVM inside the free plan's
   512 MB; `SerialGC` uses less memory than the default collector on one CPU.

Build and run it locally (needs Docker and the local PostgreSQL from the README):

```bash
docker build -t expense-tracker .
docker run --rm -p 8081:8081 \
  -e DB_URL=jdbc:postgresql://host.docker.internal:5433/expense_tracker \
  -e DB_USERNAME=expense_user -e DB_PASSWORD=change_me_local \
  expense-tracker
# open http://localhost:8081
```

## Deploying (one time)

1. **Neon**: create a project (region *AWS Europe Central 1 / Frankfurt*, close to
   the Render region). On the dashboard, *Connect* shows a connection string like

   ```text
   postgresql://neondb_owner:SECRET@ep-cool-name-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```

   Split it into the three variables Spring expects (use the host **without**
   `-pooler`, so Flyway gets a direct connection):

   | Variable | Value |
   | --- | --- |
   | `DB_URL` | `jdbc:postgresql://ep-cool-name-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require` |
   | `DB_USERNAME` | `neondb_owner` |
   | `DB_PASSWORD` | `SECRET` |

2. **Render**: *New → Blueprint*, select this repository. Render reads
   `render.yaml`, asks for the three variables above, builds the Dockerfile and
   starts the service. Render sets `PORT`; `server.port=${PORT:8081}` picks it up.
3. On first start Flyway creates the `expenses` table in Neon. Render waits until
   `/actuator/health` answers `UP`, then publishes
   `https://expense-tracker-XXXX.onrender.com`.
4. Every push to `master` triggers a new deploy (`autoDeploy: true`).

## Free-plan behaviour to know about

- The Render service sleeps after 15 minutes without traffic; the next visit
  takes about a minute to wake it up.
- Neon suspends the database after 5 minutes idle and resumes on the next query
  (a few hundred milliseconds).
