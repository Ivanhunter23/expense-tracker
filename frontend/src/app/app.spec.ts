import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClientTesting()],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  const expense = {
    id: 205,
    description: 'Billete de autobus',
    amount: 3.2,
    category: 'TRANSPORT',
    date: '2026-09-24',
  };

  it('should render the title and an empty state when the API returns no expenses', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(0);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toBe('Mis gastos');
    expect(compiled.querySelector('[data-testid="total"]')?.textContent).toContain('0.00 €');
    expect(compiled.querySelector('.list-empty')?.textContent).toContain('Todavía no hay gastos');
    expect(compiled.querySelectorAll('.expense-item').length).toBe(0);
  });

  it('should render expenses newest first with Spanish category labels', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([
      expense,
      { id: 206, description: 'Comida', amount: 12.5, category: 'FOOD', date: '2026-09-25' },
    ]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(15.7);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="total"]')?.textContent).toContain('15.70 €');
    const items = compiled.querySelectorAll('.expense-item');
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Comida');
    expect(items[0].textContent).toContain('12.50');
    expect(items[1].textContent).toContain('Billete de autobus');
    expect(items[1].textContent).toContain('3.20');
    expect(items[1].querySelector('.pill')?.textContent).toBe('Transporte');
  });

  it('should request the filtered list when a category is selected', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([expense]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(3.2);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    const filter = (fixture.nativeElement as HTMLElement).querySelector('.filter select') as HTMLSelectElement;
    filter.value = 'FOOD';
    filter.dispatchEvent(new Event('change'));
    http.expectOne({ method: 'GET', url: '/api/expenses?category=FOOD' }).flush([]);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.list-empty')?.textContent)
      .toContain('en esta categoría');
  });

  it('should create an expense and refresh the list and total', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(0);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    const form = (fixture.nativeElement as HTMLElement).querySelector('form') as HTMLFormElement;
    (form.elements.namedItem('description') as HTMLInputElement).value = 'Cine';
    (form.elements.namedItem('amount') as HTMLInputElement).value = '9.5';
    (form.elements.namedItem('category') as HTMLSelectElement).value = 'ENTERTAINMENT';
    (form.elements.namedItem('date') as HTMLInputElement).value = '2026-10-01';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const create = http.expectOne({ method: 'POST', url: '/api/expenses' });
    expect(create.request.body).toEqual({
      description: 'Cine',
      amount: 9.5,
      category: 'ENTERTAINMENT',
      date: '2026-10-01',
    });
    create.flush({ id: 1, ...create.request.body });
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([{ id: 1, ...create.request.body }]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(9.5);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cine');
  });

  it('should edit an expense and refresh the list and total', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([expense]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(3.2);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const editButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Editar');
    expect(editButton).toBeDefined();
    editButton!.click();
    await fixture.whenStable();

    const editForm = compiled.querySelector('.edit-form') as HTMLFormElement;
    expect(editForm).not.toBeNull();
    expect((editForm.elements.namedItem('description') as HTMLInputElement).value).toBe('Billete de autobus');
    expect((editForm.elements.namedItem('amount') as HTMLInputElement).value).toBe('3.2');
    expect((editForm.elements.namedItem('category') as HTMLSelectElement).value).toBe('TRANSPORT');
    expect((editForm.elements.namedItem('date') as HTMLInputElement).value).toBe('2026-09-24');

    (editForm.elements.namedItem('description') as HTMLInputElement).value = 'Billete de tren';
    editForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const update = http.expectOne({ method: 'PUT', url: '/api/expenses/205' });
    expect(update.request.body).toEqual({
      description: 'Billete de tren',
      amount: 3.2,
      category: 'TRANSPORT',
      date: '2026-09-24',
    });
    update.flush({ ...expense, description: 'Billete de tren' });
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([{ ...expense, description: 'Billete de tren' }]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(3.2);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    expect(compiled.textContent).toContain('Billete de tren');
    expect(compiled.querySelector('.edit-form')).toBeNull();
  });

  it('should delete an expense and refresh', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([expense]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(3.2);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    const deleteButton = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Eliminar');
    deleteButton!.click();
    http.expectOne({ method: 'DELETE', url: '/api/expenses/205' }).flush(null);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(0);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.expense-item').length).toBe(0);
  });

  it('should show an error when saving fails', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(0);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([]);
    await fixture.whenStable();

    const form = (fixture.nativeElement as HTMLElement).querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    http.expectOne({ method: 'POST', url: '/api/expenses' })
      .flush({ errors: {} }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudo guardar el gasto');
  });

  it('should show each category with its share of total spending', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: '/api/expenses' }).flush([]);
    http.expectOne({ method: 'GET', url: '/api/expenses/total' }).flush(40);
    http.expectOne({ method: 'GET', url: '/api/expenses/summary' }).flush([
      { category: 'FOOD', total: 30, count: 2 },
      { category: 'TRANSPORT', total: 10, count: 1 },
    ]);
    await fixture.whenStable();

    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('.summary-row');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Comida');
    expect(rows[0].textContent).toContain('30.00 €');
    expect(rows[0].querySelector('.summary-share')?.textContent).toBe('75%');
    expect((rows[0].querySelector('.bar-fill') as HTMLElement).style.width).toBe('75%');
    expect(rows[1].querySelector('.summary-share')?.textContent).toBe('25%');
  });
});
