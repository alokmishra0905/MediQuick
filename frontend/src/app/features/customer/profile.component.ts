import { DatePipe, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService } from '../../core/api.services';
import { AuthService } from '../../core/auth.service';
import { User } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-profile',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <h1 class="h3 mb-3">My profile</h1>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" />
    <div class="row g-4" *ngIf="user">
      <div class="col-md-7">
        <form class="card p-3" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="mb-3"><label class="form-label" for="email">Email</label><input id="email" class="form-control" [value]="user.email" disabled /></div>
          <div class="mb-3">
            <label class="form-label" for="fullName">Full name</label>
            <input id="fullName" class="form-control" formControlName="fullName" [class.is-invalid]="form.controls.fullName.invalid && form.controls.fullName.touched" />
            <div class="invalid-feedback">Name is required (2-100 characters).</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="phone">Phone</label>
            <input id="phone" class="form-control" formControlName="phone" [class.is-invalid]="form.controls.phone.invalid" />
            <div class="invalid-feedback">Use 7-15 digits (a leading + is allowed).</div>
          </div>
          <div class="mb-3"><label class="form-label" for="address">Default delivery address</label><textarea id="address" rows="3" class="form-control" formControlName="address"></textarea></div>
          <button class="btn btn-primary" [disabled]="saving">Save changes</button>
        </form>
      </div>
      <div class="col-md-5">
        <div class="card p-3 mq-stat">
          <div class="text-muted small">Role</div><div class="fw-semibold mb-2">{{ user.role }}</div>
          <div *ngIf="user.role === 'Customer'">
            <div class="text-muted small">Loyalty points</div><div class="value">{{ user.loyaltyPoints }}</div>
            <div class="small text-muted">Earn 1 point per 10 spent on delivered orders. Redeem at checkout.</div>
          </div>
          <div class="text-muted small mt-2">Member since {{ user.createdAt | date:'mediumDate' }}</div>
        </div>
      </div>
    </div>`
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(AdminService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  user: User | null = null;
  loading = true;
  saving = false;
  error: string | null = null;

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone: ['', Validators.pattern(/^\+?[0-9]{7,15}$/)],
    address: ['', Validators.maxLength(500)]
  });

  ngOnInit(): void {
    this.service.profile().subscribe({
      next: (u) => { this.user = u; this.form.patchValue({ fullName: u.fullName, phone: u.phone ?? '', address: u.address ?? '' }); this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const v = this.form.getRawValue();
    this.service.updateProfile({ fullName: v.fullName, phone: v.phone || null, address: v.address || null }).subscribe({
      next: (u) => { this.user = u; this.auth.updateStoredUser(u); this.toast.success('Profile updated.'); this.saving = false; },
      error: (e) => { this.toast.error(getErrorMessage(e)); this.saving = false; }
    });
  }
}
