import { NgFor, NgIf } from '@angular/common';
import { Component, Input, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { CatalogService } from '../../core/api.services';
import { CartActions } from '../../core/cart-actions';
import { Category, Medicine, PagedResult } from '../../core/models';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent, MedicineCardComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-catalog',
  standalone: true,
  imports: [ReactiveFormsModule, NgFor, NgIf, MedicineCardComponent, LoadingComponent, AlertComponent],
  template: `
    <h1 class="h3 mb-3">Medicine catalogue</h1>
    <form [formGroup]="filters" class="card p-3 mb-4" role="search">
      <div class="row g-2 align-items-end">
        <div class="col-md-4">
          <label for="search" class="form-label small mb-1">Search by name</label>
          <input id="search" class="form-control" formControlName="search" placeholder="e.g. Paracetamol" />
        </div>
        <div class="col-md-3">
          <label for="category" class="form-label small mb-1">Category</label>
          <select id="category" class="form-select" formControlName="categoryId">
            <option [ngValue]="null">All categories</option>
            <option *ngFor="let c of categories" [ngValue]="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div class="col-6 col-md-1"><label for="min" class="form-label small mb-1">Min ₹</label><input id="min" type="number" min="0" class="form-control" formControlName="minPrice" /></div>
        <div class="col-6 col-md-1"><label for="max" class="form-label small mb-1">Max ₹</label><input id="max" type="number" min="0" class="form-control" formControlName="maxPrice" /></div>
        <div class="col-md-2">
          <label for="sort" class="form-label small mb-1">Sort</label>
          <select id="sort" class="form-select" formControlName="sort">
            <option value="">Name (A-Z)</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
        <div class="col-md-1"><button type="button" class="btn btn-outline-secondary w-100" (click)="reset()">Reset</button></div>
      </div>
    </form>

    <mq-loading *ngIf="loading" text="Loading medicines..." />
    <mq-alert [message]="error" (retry)="load()" />

    <ng-container *ngIf="result && !loading">
      <p class="text-muted small" aria-live="polite">{{ result.totalCount }} medicine(s) found</p>
      <div *ngIf="result.items.length === 0" class="card p-4 text-center text-muted">No medicines match your filters.</div>
      <div class="row g-3">
        <div class="col-sm-6 col-lg-4 col-xl-3" *ngFor="let m of result.items">
          <mq-medicine-card [medicine]="m" (add)="actions.add($event)" />
        </div>
      </div>
      <nav *ngIf="result.totalPages > 1" class="d-flex justify-content-center align-items-center gap-3 mt-4" aria-label="Pagination">
        <button class="btn btn-outline-primary" [disabled]="page <= 1" (click)="go(page - 1)">Previous</button>
        <span>Page {{ result.page }} of {{ result.totalPages }}</span>
        <button class="btn btn-outline-primary" [disabled]="page >= result.totalPages" (click)="go(page + 1)">Next</button>
      </nav>
    </ng-container>`
})
export class CatalogComponent implements OnInit {
  /** Optional ?categoryId= from the home page (route input binding passes strings). */
  @Input() categoryId?: string;

  private readonly catalog = inject(CatalogService);
  private readonly fb = inject(FormBuilder);
  readonly actions = inject(CartActions);

  categories: Category[] = [];
  result: PagedResult<Medicine> | null = null;
  loading = false;
  error: string | null = null;
  page = 1;

  readonly filters = this.fb.group({
    search: [''],
    categoryId: [null as number | null],
    minPrice: [null as number | null],
    maxPrice: [null as number | null],
    sort: ['']
  });

  ngOnInit(): void {
    if (this.categoryId) this.filters.patchValue({ categoryId: Number(this.categoryId) }, { emitEvent: false });
    this.catalog.categories().subscribe({ next: (c) => (this.categories = c), error: () => undefined });
    // RxJS: wait until the user stops typing, then reload.
    this.filters.valueChanges.pipe(debounceTime(300), distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)))
      .subscribe(() => { this.page = 1; this.load(); });
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    const f = this.filters.getRawValue();
    this.catalog.search({ search: f.search ?? '', categoryId: f.categoryId, minPrice: f.minPrice, maxPrice: f.maxPrice, sort: f.sort ?? '', page: this.page, pageSize: 12 })
      .subscribe({
        next: (r) => { this.result = r; this.loading = false; },
        error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
      });
  }

  go(page: number): void { this.page = page; this.load(); }
  reset(): void { this.filters.reset({ search: '', categoryId: null, minPrice: null, maxPrice: null, sort: '' }); }
}
