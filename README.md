# Expense Tracker

[![CI](https://github.com/Ivanhunter23/expense-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Ivanhunter23/expense-tracker/actions/workflows/ci.yml)

A full-stack personal expense tracker: record expenses, filter them by category
and see where the money goes. REST API in **Java 21 / Spring Boot**, data in
**PostgreSQL**, UI in **Angular**, shipped as a single Docker image.

**Live demo:** [expense-tracker-xp71.onrender.com](https://expense-tracker-xp71.onrender.com)
<sub>Hosted on a free plan: the first visit after a quiet period can take about a minute while the server wakes up.</sub>

![Desktop view](docs/screenshots/desktop.png)

<details>
<summary>Mobile view</summary>

<img src="docs/screenshots/mobile.png" alt="Mobile view" width="320">
</details>

## Features

- Create, edit and delete expenses (description, amount, category, date).
- Filter the list by category; newest expenses first.
- Overall total and a per-category breakdown with share-of-spending bars,
  computed in SQL with `GROUP BY`.
- Input validation on the server with clear `400` error responses.
- Responsive layout for desktop and mobile.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Java 21, Spring Boot 4 (Web, Data JPA, Validation, Actuator), Hibernate |
| Database | PostgreSQL, schema versioned with Flyway migrations |
| Frontend | Angular 22 (standalone components, signals), TypeScript, CSS |
| Testing | JUnit 5, Mockito, MockMvc, Testcontainers, Vitest |
| Delivery | Docker multi-stage build, GitHub Actions CI, Render + Neon |

## Architecture

```text
Angular (signals, ExpenseApi service)
   │  fetch /api/expenses...
   ▼
ExpenseController ─▶ ExpenseService ─▶ ExpenseRepository (Spring Data JPA)
   │                                        │
   │  Bean Validation, ApiExceptionHandler  ▼
   └──────────── JSON ◀──────────── PostgreSQL (Flyway schema)
```

In production one Spring Boot process serves both the Angular files and the
API, so the browser talks to a single origin (no CORS setup).
See [docs/06-docker-and-render.md](docs/06-docker-and-render.md).

## REST API

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/api/expenses` | All expenses. `?category=FOOD` filters. |
| `GET` | `/api/expenses/{id}` | One expense, or `404`. |
| `POST` | `/api/expenses` | Create: `201`, or `400` with field errors. |
| `PUT` | `/api/expenses/{id}` | Replace: `200`, `404` or `400`. |
| `DELETE` | `/api/expenses/{id}` | `204`, or `404`. |
| `GET` | `/api/expenses/total` | Sum of all amounts. |
| `GET` | `/api/expenses/summary` | Total and count per category, highest first. |
| `GET` | `/actuator/health` | `{"status":"UP"}` when the app and database are healthy. |

Request body for `POST` / `PUT`:

```json
{ "description": "Bus ticket", "amount": 3.20, "category": "TRANSPORT", "date": "2026-09-26" }
```

Categories: `FOOD`, `TRANSPORT`, `ENTERTAINMENT`, `HEALTH`, `UTILITIES`, `OTHER`.

## Run it locally

Requirements: JDK 21, Maven, Node 22.22+ or 24, Docker (for PostgreSQL and the
integration tests).

```bash
# 1. PostgreSQL on port 5433
docker run -d --name expense-tracker-db -p 127.0.0.1:5433:5432 \
  -e POSTGRES_DB=expense_tracker -e POSTGRES_USER=expense_user \
  -e POSTGRES_PASSWORD=change_me_local \
  -v expense-tracker-data:/var/lib/postgresql/data postgres:17

# 2. Credentials for the API
cp .env.example .env          # then set DB_USERNAME=expense_user, DB_PASSWORD=change_me_local

# 3. API on http://localhost:8081 (Flyway creates the table on first start)
mvn spring-boot:run

# 4. Frontend on http://localhost:4200 (proxies /api to :8081)
cd frontend && npm install && npm start
```

Or run the production image: see
[docs/06-docker-and-render.md](docs/06-docker-and-render.md#how-the-dockerfile-works).

All settings can be overridden with environment variables (`PORT`,
`DATABASE_URL` or `DB_URL` / `DB_USERNAME` / `DB_PASSWORD`, ...); see
[docs/01-configuration.md](docs/01-configuration.md).

## Tests

```bash
mvn test                              # backend: unit, MockMvc and Testcontainers tests (Docker required)
cd frontend && npm test -- --watch=false   # frontend component tests
```

| Test class | What it checks |
| --- | --- |
| `ExpenseServiceTest` | Service logic with a mocked repository (Mockito). |
| `ExpenseControllerTest` | Controller methods called directly. |
| `ExpenseControllerWebTest` | HTTP routes, status codes, JSON and validation (MockMvc). |
| `ExpenseRepositoryIntegrationTest` | JPA queries against a real PostgreSQL in Testcontainers. |
| `frontend/src/app/app.spec.ts` | UI rendering, create / edit / delete / filter flows, summary panel, errors. |

GitHub Actions runs all of them, plus the Docker build, on every pull request.

## How it was built

Each step has its own commit and a short write-up of how it works:

1. [Configuration for local and production runs](docs/01-configuration.md)
2. [Spending summary by category (API)](docs/02-category-summary.md)
3. [Frontend: one service for all API calls](docs/03-frontend-api-service.md)
4. [Frontend: responsive user interface](docs/04-frontend-ui.md)
5. [Frontend: category summary panel](docs/05-category-summary-panel.md)
6. [One Docker image on Render with Neon PostgreSQL](docs/06-docker-and-render.md)
7. [Continuous integration with GitHub Actions](docs/07-continuous-integration.md)
8. [One `DATABASE_URL` for Neon and Render](docs/08-database-url.md)

The original Spanish API guide, with step-by-step `curl` examples, is in
[docs/README.es.md](docs/README.es.md).

## Project structure

```text
src/main/java/com/ivan/expensetracker/   Spring Boot API (controller, service, repository, entity, DTOs)
src/main/resources/db/migration/         Flyway SQL migrations
src/test/java/...                        JUnit, Mockito, MockMvc and Testcontainers tests
frontend/src/app/                        Angular component, ExpenseApi service, models, tests
Dockerfile, render.yaml                  Production build and Render deployment
.github/workflows/ci.yml                 Continuous integration
docs/                                    Step-by-step documentation and screenshots
```
