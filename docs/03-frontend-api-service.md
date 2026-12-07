# 03 · Frontend: one service for all API calls

## What changed

| File | Purpose |
| --- | --- |
| `frontend/src/app/expense.ts` | Types shared by the whole frontend: `Expense`, `ExpenseRequest`, `CategorySummary`, the `Category` union type and the `CATEGORIES` list with Spanish labels. |
| `frontend/src/app/expense-api.ts` | New `ExpenseApi` service. It is the only file that knows the backend URLs. |
| `frontend/src/app/app.ts` | The `App` component now asks `ExpenseApi` for data instead of calling `HttpClient` directly. The create and edit forms share `readExpenseForm()`. |

Behaviour is unchanged; the existing component tests pass without changes.

## How it works

```text
App component ──calls──▶ ExpenseApi.list('FOOD')
                           │ returns Observable<Expense[]>
                           ▼
                        HttpClient.get('/api/expenses?category=FOOD')
                           │ (dev server proxy or same origin in production)
                           ▼
                        Spring Boot ExpenseController
```

1. **Who creates `ExpenseApi`?** `@Injectable({ providedIn: 'root' })` tells
   Angular's dependency injection to create one instance for the whole app the
   first time something asks for it. `inject(ExpenseApi)` in the component is
   that request; it is the frontend equivalent of Spring injecting
   `ExpenseService` into `ExpenseController` through its constructor.
2. **What does a method return?** An `Observable`. Nothing is sent until someone
   calls `.subscribe(...)`. The component subscribes and, in the `next`
   callback, stores the result in a `signal`; the template re-renders
   automatically when a signal changes.
3. **Why a separate service?** The component should describe *what the screen
   does* (load, create, edit, delete). The service describes *how to talk to the
   backend*. If a URL changes, only one file changes, and the summary panel added
   later reuses the same service.
4. **Why `ExpenseRequest = Omit<Expense, 'id'>`?** It mirrors the backend's
   `CreateExpenseRequest` record: the client sends four fields and the database
   generates the `id`. TypeScript now rejects a request object that is missing a
   field or has a misspelt one.
5. **`Category` as a union type** (`'FOOD' | 'TRANSPORT' | ...`) mirrors the Java
   `Category` enum, so a typo such as `'FODO'` is a compile error instead of a
   `400 Bad Request` at runtime.

## Try it

```bash
cd frontend
npm test       # Vitest component tests
```
