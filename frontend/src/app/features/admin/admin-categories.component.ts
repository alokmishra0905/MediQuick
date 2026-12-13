import { NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CatalogService } from '../../core/api.services';
import { Category } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-admin-categories',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, LoadingComponent, AlertComponent],
  template: `
    <h1 class="h3 mb-3">Manage categories</h1>
    <div class="row g-4">
      <div class="col-lg-4">
        <form class="card p-3" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <h2 class="h5">{{ editingId ? 'Edit category' : 'New category' }}</h2>
          <mq-alert [message]="formError" />
          <label class="form-label" for="c-name">Name</label>
          <input id="c-name" class="form-control mb-2" formControlName="name" [class.is-invalid]="form.controls.name.invalid && form.controls.name.touched" />
          <div class="invalid-feedback">Name is required.</div>
          <label class="form-label" for="c-desc">Description</label>
          <textarea id="c-desc" rows="2" class="form-control mb-3" formControlName="description"></textarea>
          <div class="d-flex gap-2"><button class="btn btn-primary" [disabled]="saving">Save</button><button type="button" class="btn btn-outline-secondary" *ngIf="editingId" (click)="reset()">Cancel</button></div>
        </form>
      </div>
      <div class="col-lg-8">
        <mq-loading *ngIf="loading" />
        <mq-alert [message]="error" (retry)="load()" />
        <div class="card p-3 table-responsive" *ngIf="!loading">
          <table class="table mb-0">
            <caption class="visually-hidden">Categories</caption>
            <thead><tr><th>Name</th><th>Description</th><th>Medicines</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let c of items"><td>{{ c.name }}</td><td class="text-muted small">{{ c.description }}</td><td>{{ c.medicineCount }}</td>
                <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" (click)="edit(c)">Edit</button><button class="btn btn-sm btn-outline-danger" (click)="remove(c)">Delete</button></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>`
})
export class AdminCategoriesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(CatalogService);
  private readonly toast = inject(ToastService);

  items: Category[] = [];
  loading = true;
  saving = false;
  editingId: number | null = null;
  error: string | null = null;
  formError: string | null = null;
  readonly form = this.fb.nonNullable.group({ name: ['', [Validators.required, Validators.maxLength(100)]], description: [''] });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.categories().subscribe({
      next: (c) => { this.items = c; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  edit(c: Category): void { this.editingId = c.id; this.form.reset({ name: c.name, description: c.description ?? '' }); }
  reset(): void { this.editingId = null; this.formError = null; this.form.reset({ name: '', description: '' }); }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    this.formError = null;
    const v = this.form.getRawValue();
    const request = this.editingId ? this.service.updateCategory(this.editingId, v) : this.service.createCategory(v);
    request.subscribe({
      next: () => { this.toast.success('Category saved.'); this.saving = false; this.reset(); this.load(); },
      error: (e) => { this.formError = getErrorMessage(e); this.saving = false; }
    });
  }

  remove(c: Category): void {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    this.service.deleteCategory(c.id).subscribe({
      next: () => { this.toast.success('Category deleted.'); this.load(); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
