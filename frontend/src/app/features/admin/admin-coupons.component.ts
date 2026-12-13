import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService } from '../../core/api.services';
import { Coupon } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-admin-coupons',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <h1 class="h3 mb-3">Coupons &amp; discount codes</h1>
    <div class="row g-4">
      <div class="col-lg-4">
        <form class="card p-3" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <h2 class="h5">{{ editingId ? 'Edit coupon' : 'New coupon' }}</h2>
          <mq-alert [message]="formError" />
          <label class="form-label" for="cp-code">Code</label>
          <input id="cp-code" class="form-control mb-2" formControlName="code" [class.is-invalid]="bad('code')" />
          <label class="form-label" for="cp-desc">Description</label>
          <input id="cp-desc" class="form-control mb-2" formControlName="description" />
          <label class="form-label" for="cp-pct">Discount %</label>
          <input id="cp-pct" type="number" class="form-control mb-2" formControlName="discountPercent" [class.is-invalid]="bad('discountPercent')" />
          <label class="form-label" for="cp-exp">Expiry date</label>
          <input id="cp-exp" type="date" class="form-control mb-2" formControlName="expiryDate" [class.is-invalid]="bad('expiryDate')" />
          <div class="form-check mb-3"><input id="cp-act" type="checkbox" class="form-check-input" formControlName="isActive" /><label for="cp-act" class="form-check-label">Active</label></div>
          <div class="d-flex gap-2"><button class="btn btn-primary" [disabled]="saving">Save</button><button type="button" *ngIf="editingId" class="btn btn-outline-secondary" (click)="reset()">Cancel</button></div>
        </form>
      </div>
      <div class="col-lg-8">
        <mq-loading *ngIf="loading" />
        <mq-alert [message]="error" (retry)="load()" />
        <div class="card p-3 table-responsive" *ngIf="!loading">
          <table class="table mb-0">
            <caption class="visually-hidden">Coupons</caption>
            <thead><tr><th>Code</th><th>Discount</th><th>Expires</th><th>Status</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let c of items"><td><strong>{{ c.code }}</strong><div class="small text-muted">{{ c.description }}</div></td><td>{{ c.discountPercent }}%</td><td>{{ c.expiryDate | date:'mediumDate' }}</td>
                <td><span class="badge" [class.text-bg-success]="c.isActive" [class.text-bg-secondary]="!c.isActive">{{ c.isActive ? 'Active' : 'Inactive' }}</span></td>
                <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" (click)="edit(c)">Edit</button><button class="btn btn-sm btn-outline-danger" (click)="remove(c)">Delete</button></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>`
})
export class AdminCouponsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(AdminService);
  private readonly toast = inject(ToastService);

  items: Coupon[] = [];
  loading = true;
  saving = false;
  editingId: number | null = null;
  error: string | null = null;
  formError: string | null = null;

  readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    description: [''],
    discountPercent: [10, [Validators.required, Validators.min(1), Validators.max(90)]],
    expiryDate: ['', Validators.required],
    isActive: [true]
  });

  ngOnInit(): void { this.load(); }

  bad(name: 'code' | 'discountPercent' | 'expiryDate'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.coupons().subscribe({
      next: (c) => { this.items = c; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  edit(c: Coupon): void { this.editingId = c.id; this.form.reset({ code: c.code, description: c.description ?? '', discountPercent: c.discountPercent, expiryDate: c.expiryDate.substring(0, 10), isActive: c.isActive }); }
  reset(): void { this.editingId = null; this.formError = null; this.form.reset({ code: '', description: '', discountPercent: 10, expiryDate: '', isActive: true }); }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    this.formError = null;
    this.service.saveCoupon(this.form.getRawValue(), this.editingId ?? undefined).subscribe({
      next: () => { this.toast.success('Coupon saved.'); this.saving = false; this.reset(); this.load(); },
      error: (e) => { this.formError = getErrorMessage(e); this.saving = false; }
    });
  }

  remove(c: Coupon): void {
    if (!confirm(`Delete coupon ${c.code}?`)) return;
    this.service.deleteCoupon(c.id).subscribe({
      next: () => { this.toast.success('Coupon removed.'); this.load(); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
