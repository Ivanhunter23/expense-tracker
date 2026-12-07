export type Category = 'FOOD' | 'TRANSPORT' | 'ENTERTAINMENT' | 'HEALTH' | 'UTILITIES' | 'OTHER';

/** An expense as returned by the API. */
export interface Expense {
  id: number;
  description: string;
  amount: number;
  category: Category;
  date: string; // YYYY-MM-DD
}

/** Body sent on POST and PUT: everything except the id. */
export type ExpenseRequest = Omit<Expense, 'id'>;

/** One row of GET /api/expenses/summary. */
export interface CategorySummary {
  category: Category;
  total: number;
  count: number;
}

/** Categories in display order, with their Spanish labels. */
export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'FOOD', label: 'Comida' },
  { value: 'TRANSPORT', label: 'Transporte' },
  { value: 'ENTERTAINMENT', label: 'Entretenimiento' },
  { value: 'HEALTH', label: 'Salud' },
  { value: 'UTILITIES', label: 'Utilidades' },
  { value: 'OTHER', label: 'Otros' },
];

export function categoryLabel(category: Category): string {
  return CATEGORIES.find((c) => c.value === category)?.label ?? category;
}
