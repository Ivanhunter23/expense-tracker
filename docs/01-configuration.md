# 01 · Configuration for local and production runs

## What changed

`src/main/resources/application.properties` no longer hardcodes the port or the
database URL. Every value uses Spring's `${NAME:default}` placeholder syntax:

| Property | Environment variable | Default (local) |
| --- | --- | --- |
| `server.port` | `PORT` | `8081` |
| `spring.datasource.url` | `DB_URL` | `jdbc:postgresql://localhost:5433/expense_tracker` |
| `spring.datasource.username` | `DB_USERNAME` | none (required) |
| `spring.datasource.password` | `DB_PASSWORD` | none (required) |
| `spring.datasource.hikari.maximum-pool-size` | `DB_POOL_SIZE` | `5` |
| `spring.jpa.show-sql` | `JPA_SHOW_SQL` | `false` |

A single `DATABASE_URL` can replace the three database variables; see
[08-database-url.md](08-database-url.md).

The `spring-boot-starter-actuator` dependency was added and only the
`/actuator/health` endpoint is exposed.

## How it works

1. **Who reads the values?** When `SpringApplication.run(...)` starts, Spring
   Boot builds an `Environment` from several sources, in priority order:
   command-line arguments, OS environment variables, the optional `.env` file
   (imported with `spring.config.import`), and finally `application.properties`.
2. **How is `${PORT:8081}` resolved?** Spring looks for a property or environment
   variable called `PORT`. If it exists (Render always sets it), its value is
   used; otherwise the text after the colon (`8081`) is used.
3. **Why does that matter for deployment?** Hosting platforms decide the port and
   the database location for you. The same JAR now runs unchanged on a laptop and
   in the cloud; only the environment differs. No secrets live in Git.
4. **Why a small connection pool?** HikariCP opens 10 connections by default.
   Free Postgres plans limit connections, and this app handles little traffic,
   so 5 is plenty.
5. **Why `open-in-view=false`?** By default Spring keeps the JPA session open
   until the HTTP response is written, which hides lazy-loading bugs and holds
   database connections longer. The service layer already loads everything it
   needs, so it can be turned off.
6. **What is `/actuator/health`?** Actuator registers a controller that answers
   `{"status":"UP"}` when the app and its database connection are healthy. Render
   calls it after each deploy and only switches traffic to the new version once
   it answers `UP`.

## Try it

```bash
DB_USERNAME=expense_user DB_PASSWORD=change_me_local mvn spring-boot:run
curl http://localhost:8081/actuator/health
# {"groups":["liveness","readiness"],"status":"UP"}

# Same JAR on another port, as a platform would run it:
PORT=9090 DB_USERNAME=expense_user DB_PASSWORD=change_me_local \
  java -jar target/expense-tracker-1.0-SNAPSHOT.jar
```

## Housekeeping

The empty `untitled/` folder (IntelliJ leftovers) was removed.
