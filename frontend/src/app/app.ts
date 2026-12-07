import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CATEGORIES, Category, Expense, ExpenseRequest, categoryLabel } from './expense';
import { ExpenseApi } from './expense-api';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  imports: [DecimalPipe],
})
export class App {
  private readonly api = inject(ExpenseApi);

  protected readonly title = signal('Mis gastos');
  protected readonly categories = CATEGORIES;

  protected readonly expenses = signal<Expense[]>([]);
  protected readonly errorMessage = signal('');
  protected readonly selectedCategory = signal('');
  protected readonly total = signal(0);
  protected readonly editingExpense = signal<Expense | null>(null);

  /** Newest first; ties broken by id so the order is stable. */
  protected readonly sortedExpenses = computed(() =>
    [...this.expenses()].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  );

  /** Default value for the date input: today in the user's time zone, YYYY-MM-DD. */
  protected readonly today = new Date().toLocaleDateString('sv-SE');

  protected readonly label = categoryLabel;

  constructor() {
    this.loadExpenses();
    this.loadTotal();
  }

  onFilterChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedCategory.set(select.value);
    this.loadExpenses();
  }

  loadExpenses(): void {
    this.api.list(this.selectedCategory()).subscribe({
      next: (data) => this.expenses.set(data),
      error: () => this.errorMessage.set('No se pudo conectar con el servidor'),
    });
  }

  loadTotal(): void {
    this.api.total().subscribe((value) => {
      this.total.set(value);
    });
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;

    this.api.create(readExpenseForm(form)).subscribe({
      next: () => {
        this.errorMessage.set('');
        this.refresh();
        form.reset();
        (form.elements.namedItem('date') as HTMLInputElement).value = this.today;
      },
      error: () => this.errorMessage.set('No se pudo guardar el gasto'),
    });
  }

  deleteExpense(id: number): void {
    this.api.delete(id).subscribe({
      next: () => this.refresh(),
      error: () => this.errorMessage.set('No se pudo eliminar el gasto'),
    });
  }

  startEditing(expense: Expense): void {
    this.editingExpense.set(expense);
    this.errorMessage.set('');
  }

  cancelEditing(): void {
    this.editingExpense.set(null);
    this.errorMessage.set('');
  }

  onEditSubmit(event: Event, id: number): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;

    this.api.update(id, readExpenseForm(form)).subscribe({
      next: () => {
        this.editingExpense.set(null);
        this.errorMessage.set('');
        this.refresh();
      },
      error: () => this.errorMessage.set('No se pudo actualizar el gasto'),
    });
  }

  /** Reload everything that depends on the stored expenses. */
  private refresh(): void {
    this.loadExpenses();
    this.loadTotal();
  }
}

/** Reads the four inputs shared by the create and edit forms. */
function readExpenseForm(form: HTMLFormElement): ExpenseRequest {
  const values = new FormData(form);
  return {
    description: String(values.get('description')),
    amount: Number(values.get('amount')),
    category: values.get('category') as Category,
    date: String(values.get('date')),
  };
}
