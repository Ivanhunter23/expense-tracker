import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CategorySummary, Expense, ExpenseRequest } from './expense';

/**
 * The only place in the frontend that knows the backend URLs.
 * Components call these methods and subscribe to the Observables they return.
 */
@Injectable({ providedIn: 'root' })
export class ExpenseApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/expenses';

  list(category = ''): Observable<Expense[]> {
    const url = category ? `${this.baseUrl}?category=${category}` : this.baseUrl;
    return this.http.get<Expense[]>(url);
  }

  total(): Observable<number> {
    return this.http.get<number>(`${this.baseUrl}/total`);
  }

  summary(): Observable<CategorySummary[]> {
    return this.http.get<CategorySummary[]>(`${this.baseUrl}/summary`);
  }

  create(request: ExpenseRequest): Observable<Expense> {
    return this.http.post<Expense>(this.baseUrl, request);
  }

  update(id: number, request: ExpenseRequest): Observable<Expense> {
    return this.http.put<Expense>(`${this.baseUrl}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
