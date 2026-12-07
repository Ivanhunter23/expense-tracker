# 05 · Frontend: "Por categoría" summary panel

## What changed

A new card under the create form shows, for every category with expenses:
the Spanish label, how many expenses it has, the amount spent, and a coloured
bar with its percentage of all spending. Data comes from
`GET /api/expenses/summary` (see [02-category-summary.md](02-category-summary.md)).

## How it works

```text
App constructor / refresh()
→ loadSummary()
→ ExpenseApi.summary()            GET /api/expenses/summary
→ summary.set(rows)               signal<CategorySummary[]>
→ summaryWithShare (computed)     adds share = round(total / grandTotal * 100)
→ template @for row → label, total, bar width = share%
```

1. **When is it loaded?** Once when the component is created, and again in
   `refresh()` after every create, edit or delete. Every change to the data
   therefore reloads three things: the list, the total and the summary.
2. **Why compute the percentage in the frontend?** The server already returns
   each category's total. The percentage is only a way of *displaying* those
   numbers, so it belongs to the view. `summaryWithShare` is a `computed` signal:
   it adds a `share` field to each row and recalculates automatically when
   `summary` changes.
3. **Bar width binding.** `[style.width.%]="row.share"` sets the inline style
   `width: 35%`. Angular appends the `%` unit for you.
4. **Bar colour.** Each row has `data-category="FOOD"` etc. The same CSS rules
   that colour the pills set the `--c` variable, and `.bar-fill` uses
   `background: var(--c)`.
5. **Accessibility.** The bar has `role="img"` and an `aria-label` such as
   "Comida: 35%", so screen readers announce the value instead of an empty div.

## Tests

`app.spec.ts` → *should show each category with its share of total spending*
answers the summary request with FOOD = 30 and TRANSPORT = 10 and checks the
labels, amounts, `75%` / `25%` text and the bar's inline width. Every other test
now also answers the summary request, because the component makes it on start.
