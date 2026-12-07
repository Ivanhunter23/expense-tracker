# 04 · Frontend: a real user interface

## What changed

The Angular starter placeholder (comments, unused CSS) was removed from
`app.html` and replaced with a responsive layout:

- **Header** with the app title.
- **Stat cards**: overall total (from `GET /api/expenses/total`) and how many
  expenses are currently shown.
- **"Nuevo gasto" card**: the create form. The date defaults to today and is
  restored after each save.
- **"Gastos" card**: category filter and the list, newest first, with a coloured
  pill per category, inline editing and delete buttons.
- **Error banner** (`role="alert"`) when a request fails, including when the
  list cannot be loaded at all.

Styles live in `frontend/src/styles.css`, using CSS custom properties
(`--primary`, `--cat-food`, ...). On screens narrower than 860px the two columns
stack.

## How it works

1. **Sorting with `computed`.** The API returns expenses in database order.
   `sortedExpenses = computed(() => [...this.expenses()].sort(...))` creates a
   *derived signal*: Angular re-runs the function only when `expenses` changes.
   The spread `[...]` copies the array first, because `sort()` mutates in place
   and the signal's value must not be changed behind its back.
2. **Category options come from data.** Both `<select>` elements loop over
   `CATEGORIES` with `@for`, so the labels are defined once in `expense.ts`.
   In the edit form, `[selected]="c.value === expense.category"` pre-selects the
   current category on the matching `<option>`.
3. **Category colours without TypeScript.** Each pill gets
   `[attr.data-category]="expense.category"` (for example
   `data-category="FOOD"`). The CSS rule `[data-category="FOOD"] { --c: ... }`
   sets a variable that the `.pill` class uses for text and background colour.
4. **Today's date.** `new Date().toLocaleDateString('sv-SE')` formats the date as
   `YYYY-MM-DD` (the Swedish locale happens to use ISO format), which is exactly
   what `<input type="date">` and the backend's `LocalDate` expect, in the user's
   own time zone.
5. **Why global styles?** Angular's production build warns when a single
   component's CSS exceeds 4 kB. This app has one component, so a global
   stylesheet is simpler and stays within the budget.

## Tests

`frontend/src/app/app.spec.ts` now covers: empty state, sorted list with labels,
filtering (`GET /api/expenses?category=FOOD`), create, edit, delete and the error
banner. Each test uses `HttpTestingController` to answer the HTTP requests, so no
backend is needed.

```bash
cd frontend
npm test
```
