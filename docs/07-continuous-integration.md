# 07 · Continuous integration with GitHub Actions

## What changed

`.github/workflows/ci.yml` runs on every pull request and every push to
`master`. It has three jobs:

| Job | Steps | Proves |
| --- | --- | --- |
| `backend` | `mvn -B verify` on Java 21 | All JUnit tests pass, **including** `ExpenseRepositoryIntegrationTest`, which needs Docker for Testcontainers. |
| `frontend` | `npm ci`, `npm test -- --watch=false`, `npm run build` | Component tests pass and the production build stays within its size budgets. |
| `docker` | `docker build` (not pushed) | The `Dockerfile` that Render uses still builds. Runs only if the first two jobs pass. |

## How it works

1. **Trigger.** GitHub reads every YAML file in `.github/workflows/`. The `on:`
   block says *when*: pushes to `master` and any pull request.
2. **Runner.** Each job gets a fresh Ubuntu virtual machine. `backend` and
   `frontend` run in parallel; `docker` waits for both (`needs:`).
3. **Caching.** `setup-java` with `cache: maven` and `setup-node` with
   `cache: npm` keep downloaded dependencies between runs, keyed on `pom.xml`
   and `package-lock.json`. The Docker job reuses layers through the GitHub
   Actions cache (`type=gha`).
4. **Why it matters with Render.** Render deploys every push to `master`. A
   pull request shows a red ✗ before merging if a change breaks tests or the
   image build, so a broken version never reaches the live site.

## Where to see it

The **Actions** tab of the repository, and the checks section of every pull
request. The README shows the current status with a badge.
