# Expense Tracker frontend

Angular 22 single-page app for the Expense Tracker API. See the
[main README](../README.md) for the full project.

```bash
npm install
npm start                    # http://localhost:4200, proxies /api to http://localhost:8081
npm test -- --watch=false    # Vitest component tests
npm run build                # production build in dist/frontend/browser
```

Key files: `src/app/app.ts` (component), `src/app/expense-api.ts` (HTTP calls),
`src/app/expense.ts` (types and category labels), `src/styles.css` (styles).
