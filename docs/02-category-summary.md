# 02 · Spending summary by category

## What changed

New endpoint:

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/api/expenses/summary` | `200`: one row per category that has expenses, ordered by total, highest first. |

```bash
curl http://localhost:8081/api/expenses/summary
# [{"category":"FOOD","total":32.70,"count":2},
#  {"category":"TRANSPORT","total":3.20,"count":1}]
```

Categories with no expenses are not included. With no expenses at all the
response is `[]`.

## How it works

```text
GET /api/expenses/summary
→ ExpenseController.getSummaryByCategory()
→ ExpenseService.getSummaryByCategory()
→ ExpenseRepository.summarizeByCategory()   (JPQL @Query)
→ PostgreSQL: SELECT category, SUM(amount), COUNT(*) ... GROUP BY category
→ List<CategorySummary> → JSON array
```

1. **`CategorySummary`** is a Java `record`: an immutable data carrier with
   `category`, `total` (`BigDecimal`, because it is money) and `count`. Jackson
   turns each record into a JSON object using its component names.
2. **Why a custom query instead of `findAll()` + streams?** `getTotalSpent()`
   loads every expense into memory and adds the amounts in Java. That is fine for
   a few rows, but grouping is exactly what SQL is built for: the database
   returns at most six rows (one per category) no matter how many expenses exist.
3. **The JPQL query** in `ExpenseRepository`:

   ```sql
   SELECT new com.ivan.expensetracker.CategorySummary(
              e.category, SUM(e.amount), COUNT(e))
   FROM Expense e
   GROUP BY e.category
   ORDER BY SUM(e.amount) DESC
   ```

   JPQL talks about the `Expense` *entity* and its fields, not the `expenses`
   table. Hibernate translates it to SQL. The `SELECT new ...(...)` part is a
   *constructor expression*: for each result row Hibernate calls the
   `CategorySummary` constructor with the three values, so no manual mapping is
   needed. `COUNT(e)` returns a `Long`, which matches the `long count` parameter.
4. **Who implements the method?** As with `findByCategory`, Spring Data creates
   the implementation of the interface at startup. Here the method name is not
   parsed; the `@Query` annotation supplies the query instead.
5. **Route order:** `/summary` is a literal path, so Spring prefers it over the
   pattern `/{id}`. The same rule already makes `/total` work.

## Tests

| Test | Layer | What it proves |
| --- | --- | --- |
| `ExpenseServiceTest.shouldReturnSummaryFromRepository` | Service (Mockito) | The service returns what the repository returns. |
| `ExpenseControllerWebTest.shouldReturnSummaryByCategory` | HTTP (MockMvc) | The route, status `200` and JSON shape. |
| `ExpenseRepositoryIntegrationTest.shouldSummarizeExpensesByCategoryInPostgres` | Real PostgreSQL (Testcontainers) | The JPQL query groups, sums, counts and orders correctly. |

Only the integration test executes the query for real; the other two mock the
layer below.
