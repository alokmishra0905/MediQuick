import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CatalogService } from '../../core/api.services';
import { Category, Medicine, MedicineForm } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

const IMAGES = ['tablet-blue', 'tablet-white', 'capsule-teal', 'capsule-red', 'syrup-amber', 'syrup-pink', 'cream-green', 'drops-sky', 'inhaler-blue', 'vitamin-orange', 'bandage-skin', 'device-grey'];

@Component({
  selector: 'mq-admin-medicines',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, CurrencyPipe, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h1 class="h3 mb-0">Manage medicines</h1>
      <button class="btn btn-primary" (click)="startCreate()">+ Add medicine</button>
    </div>

    <form *ngIf="editing" class="card p-3 mb-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <h2 class="h5">{{ editingId ? 'Edit medicine' : 'New medicine' }}</h2>
      <mq-alert [message]="formError" />
      <div class="row g-2">
        <div class="col-md-6"><label class="form-label" for="m-name">Name</label><input id="m-name" class="form-control" formControlName="name" [class.is-invalid]="bad('name')" /><div class="invalid-feedback">Name is required.</div></div>
        <div class="col-md-3"><label class="form-label" for="m-cat">Category</label>
          <select id="m-cat" class="form-select" formControlName="categoryId" [class.is-invalid]="bad('categoryId')">
            <option [ngValue]="0">Select...</option><option *ngFor="let c of categories" [ngValue]="c.id">{{ c.name }}</option>
          </select><div class="invalid-feedback">Choose a category.</div></div>
        <div class="col-md-3"><label class="form-label" for="m-img">Image</label>
          <select id="m-img" class="form-select" formControlName="imageUrl"><option *ngFor="let i of images" [value]="'assets/medicines/' + i + '.svg'">{{ i }}</option></select></div>
        <div class="col-12"><label class="form-label" for="m-desc">Description</label><textarea id="m-desc" rows="2" class="form-control" formControlName="description" [class.is-invalid]="bad('description')"></textarea><div class="invalid-feedback">Description is required.</div></div>
        <div class="col-md-4"><label class="form-label" for="m-maker">Manufacturer</label><input id="m-maker" class="form-control" formControlName="manufacturer" [class.is-invalid]="bad('manufacturer')" /><div class="invalid-feedback">Required.</div></div>
        <div class="col-md-4"><label class="form-label" for="m-dose">Dosage</label><input id="m-dose" class="form-control" formControlName="dosage" [class.is-invalid]="bad('dosage')" /><div class="invalid-feedback">Required.</div></div>
        <div class="col-md-4"><label class="form-label" for="m-exp">Expiry date</label><input id="m-exp" type="date" class="form-control" formControlName="expiryDate" [class.is-invalid]="bad('expiryDate')" /><div class="invalid-feedback">Required.</div></div>
        <div class="col-md-3"><label class="form-label" for="m-price">Price</label><input id="m-price" type="number" step="0.01" class="form-control" formControlName="price" [class.is-invalid]="bad('price')" /><div class="invalid-feedback">Enter a price above 0.</div></div>
        <div class="col-md-3"><label class="form-label" for="m-stock">Stock</label><input id="m-stock" type="number" class="form-control" formControlName="stockQuantity" [class.is-invalid]="bad('stockQuantity')" /><div class="invalid-feedback">0 or more.</div></div>
        <div class="col-md-3"><label class="form-label" for="m-low">Low-stock alert at</label><input id="m-low" type="number" class="form-control" formControlName="lowStockThreshold" /></div>
        <div class="col-md-3 d-flex flex-column justify-content-end">
          <div class="form-check"><input id="m-rx" type="checkbox" class="form-check-input" formControlName="requiresPrescription" /><label class="form-check-label" for="m-rx">Prescription required</label></div>
          <div class="form-check"><input id="m-active" type="checkbox" class="form-check-input" formControlName="isActive" /><label class="form-check-label" for="m-active">Visible to customers</label></div>
        </div>
      </div>
      <div class="mt-3 d-flex gap-2"><button class="btn btn-primary" [disabled]="saving">Save</button><button type="button" class="btn btn-outline-secondary" (click)="editing = false">Cancel</button></div>
    </form>

    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div *ngIf="!loading" class="card p-3 table-responsive">
      <table class="table table-hover mb-0">
        <caption class="visually-hidden">All medicines</caption>
        <thead><tr><th>Medicine</th><th>Category</th><th>Price</th><th>Stock</th><th>Expiry</th><th>Flags</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let m of items">
            <td><img class="mq-thumb me-2" [src]="m.imageUrl" alt="" />{{ m.name }}<div class="small text-muted">{{ m.dosage }}</div></td>
            <td>{{ m.categoryName }}</td><td>{{ m.price | currency:'INR':'symbol':'1.2-2' }}</td>
            <td [class.text-danger]="m.isLowStock">{{ m.stockQuantity }}</td>
            <td [class.text-danger]="m.isExpired">{{ m.expiryDate | date:'mediumDate' }}</td>
            <td><span *ngIf="m.requiresPrescription" class="badge text-bg-warning me-1">Rx</span><span *ngIf="!m.isActive" class="badge text-bg-secondary me-1">Hidden</span><span *ngIf="m.isExpired" class="badge text-bg-danger">Expired</span></td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(m)">Edit</button><button class="btn btn-sm btn-outline-danger" (click)="remove(m)">Delete</button></td>
          </tr>
        </tbody>
      </table>
    </div>`
})
export class AdminMedicinesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(CatalogService);
  private readonly toast = inject(ToastService);

  readonly images = IMAGES;
  items: Medicine[] = [];
  categories: Category[] = [];
  loading = true;
  saving = false;
  editing = false;
  editingId: number | null = null;
  error: string | null = null;
  formError: string | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.required, Validators.maxLength(2000)]],
    manufacturer: ['', [Validators.required, Validators.maxLength(150)]],
    dosage: ['', [Validators.required, Validators.maxLength(100)]],
    price: [1, [Validators.required, Validators.min(0.01)]],
    stockQuantity: [0, [Validators.required, Validators.min(0)]],
    lowStockThreshold: [10, [Validators.required, Validators.min(0)]],
    requiresPrescription: [false],
    expiryDate: ['', Validators.required],
    imageUrl: ['assets/medicines/tablet-blue.svg'],
    categoryId: [0, [Validators.required, Validators.min(1)]],
    isActive: [true]
  });

  ngOnInit(): void {
    this.service.categories().subscribe({ next: (c) => (this.categories = c) });
    this.load();
  }

  bad(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.search({ includeInactive: true, pageSize: 100 }).subscribe({
      next: (r) => { this.items = r.items; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  startCreate(): void {
    this.editingId = null;
    this.form.reset({ price: 1, stockQuantity: 0, lowStockThreshold: 10, requiresPrescription: false, imageUrl: 'assets/medicines/tablet-blue.svg', categoryId: 0, isActive: true });
    this.formError = null;
    this.editing = true;
  }

  startEdit(m: Medicine): void {
    this.editingId = m.id;
    this.form.reset({ ...m, imageUrl: m.imageUrl ?? 'assets/medicines/tablet-blue.svg', expiryDate: m.expiryDate.substring(0, 10) });
    this.formError = null;
    this.editing = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    this.formError = null;
    const body = this.form.getRawValue() as MedicineForm;
    const request = this.editingId ? this.service.update(this.editingId, body) : this.service.create(body);
    request.subscribe({
      next: () => { this.toast.success('Medicine saved.'); this.editing = false; this.saving = false; this.load(); },
      error: (e) => { this.formError = getErrorMessage(e); this.saving = false; }
    });
  }

  remove(m: Medicine): void {
    if (!confirm(`Delete ${m.name}? Medicines that were already ordered are only hidden.`)) return;
    this.service.remove(m.id).subscribe({
      next: () => { this.toast.success('Medicine removed.'); this.load(); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
