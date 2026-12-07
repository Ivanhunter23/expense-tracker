# 08 · One `DATABASE_URL` for Neon and Render

## What changed

The app now also accepts a single connection string:

```text
DATABASE_URL=postgresql://neondb_owner:SECRET@ep-cool-name-123-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

This is the format Neon's dashboard and `neon init` produce, so the value can be
pasted unchanged into `.env` locally or into Render's environment. When
`DATABASE_URL` is set it takes precedence over `DB_URL` / `DB_USERNAME` /
`DB_PASSWORD`; when it is not set, nothing changes.

`render.yaml` now asks for just this one variable.

## How it works

1. **The problem.** Spring's `spring.datasource.url` must be a JDBC URL
   (`jdbc:postgresql://host/db`), with the user and password in separate
   properties. The `postgresql://user:pass@host/db` URI cannot be used directly.
2. **`EnvironmentPostProcessor`.** `DatabaseUrlEnvironmentPostProcessor` is a
   hook that Spring Boot calls while it is building the `Environment`, *before*
   any bean (such as the `DataSource`) is created. Spring finds it through
   `src/main/resources/META-INF/spring.factories`; no annotation is involved,
   because component scanning has not started yet at this stage.
3. **Order.** It returns `Ordered.LOWEST_PRECEDENCE`, so it runs after
   `application.properties` and the `.env` import have been loaded. That is why a
   `DATABASE_URL` written in `.env` is visible to it.
4. **Conversion.** `java.net.URI` splits the string into scheme, user info, host,
   port, path and query. The processor builds:

   | Property | Value |
   | --- | --- |
   | `spring.datasource.url` | `jdbc:postgresql://ep-cool-name-123.eu-central-1.aws.neon.tech/neondb?sslmode=require` |
   | `spring.datasource.username` | `neondb_owner` |
   | `spring.datasource.password` | `SECRET` (URL-decoded, so `%40` becomes `@`) |

   and adds them as the *first* property source, so they win over the defaults.
5. **Two Neon details.**
   - `-pooler` is removed from the host. Neon's pooled endpoint runs PgBouncer
     in transaction mode, which does not suit Flyway's migration locking; the
     same host without `-pooler` is a direct connection. Five pooled Hikari
     connections are well within Neon's direct connection limit.
   - Surrounding quotes are removed. `neon init` writes `DATABASE_URL="..."`,
     and Spring's `.env` import (a properties file) would otherwise keep the
     quotes as part of the value.
   - `channel_binding=...` is a libpq (`psql`) option that the JDBC driver does
     not understand, so it is dropped. `sslmode=require` is kept: traffic to
     Neon is encrypted.

## Tests

`DatabaseUrlEnvironmentPostProcessorTest` covers the Neon URL (pooler removal,
password decoding, dropped parameter), a local URL with a port, precedence over
existing properties, the no-op case and rejection of non-PostgreSQL URLs.
