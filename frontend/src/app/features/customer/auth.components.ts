import { NgIf } from '@angular/common';
import { Component, Input, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/api.services';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, NgIf, AlertComponent],
  template: `
    <div class="row justify-content-center">
      <div class="col-md-6 col-lg-5">
        <div class="card p-4">
          <h1 class="h3 mb-3">Welcome back</h1>
          <mq-alert [message]="error" />
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label for="email" class="form-label">Email</label>
              <input id="email" type="email" class="form-control" formControlName="email" autocomplete="username"
                     [class.is-invalid]="invalid('email')" />
              <div class="invalid-feedback">Please enter a valid email address.</div>
            </div>
            <div class="mb-3">
              <label for="password" class="form-label">Password</label>
              <input id="password" type="password" class="form-control" formControlName="password" autocomplete="current-password"
                     [class.is-invalid]="invalid('password')" />
              <div class="invalid-feedback">Password is required.</div>
            </div>
            <button class="btn btn-primary w-100" type="submit" [disabled]="loading">
              <span *ngIf="loading" class="spinner-border spinner-border-sm me-2"></span>Log in
            </button>
          </form>
          <p class="mt-3 mb-0 small">New to MediQuick? <a routerLink="/register">Create an account</a></p>
        </div>
      </div>
    </div>`
})
export class LoginComponent {
  /** Bound from the ?returnUrl= query parameter (withComponentInputBinding). */
  @Input() returnUrl?: string;

  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);

  loading = false;
  error: string | null = null;
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  invalid(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.error = null;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: (res) => {
        this.cart.reset();
        const safeReturn = this.returnUrl && this.returnUrl.startsWith('/') && !this.returnUrl.startsWith('//') ? this.returnUrl : null;
        this.router.navigateByUrl(safeReturn ?? this.auth.homeRouteFor(res.user.role));
      },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }
}

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password === confirm ? null : { mismatch: true };
}

@Component({
  selector: 'mq-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, NgIf, AlertComponent],
  template: `
    <div class="row justify-content-center">
      <div class="col-md-8 col-lg-6">
        <div class="card p-4">
          <h1 class="h3 mb-3">Create your account</h1>
          <mq-alert [message]="error" />
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label for="fullName" class="form-label">Full name</label>
              <input id="fullName" class="form-control" formControlName="fullName" [class.is-invalid]="invalid('fullName')" />
              <div class="invalid-feedback">Please enter your name (2-100 characters).</div>
            </div>
            <div class="mb-3">
              <label for="email" class="form-label">Email</label>
              <input id="email" type="email" class="form-control" formControlName="email" [class.is-invalid]="invalid('email')" />
              <div class="invalid-feedback">Please enter a valid email address.</div>
            </div>
            <div class="mb-3">
              <label for="phone" class="form-label">Phone (optional)</label>
              <input id="phone" class="form-control" formControlName="phone" [class.is-invalid]="invalid('phone')" />
              <div class="invalid-feedback">Use 7-15 digits (a leading + is allowed).</div>
            </div>
            <div class="row">
              <div class="col-md-6 mb-3">
                <label for="password" class="form-label">Password</label>
                <input id="password" type="password" class="form-control" formControlName="password" autocomplete="new-password" [class.is-invalid]="invalid('password')" />
                <div class="invalid-feedback">At least 8 characters with a letter and a number.</div>
              </div>
              <div class="col-md-6 mb-3">
                <label for="confirmPassword" class="form-label">Confirm password</label>
                <input id="confirmPassword" type="password" class="form-control" formControlName="confirmPassword" autocomplete="new-password"
                       [class.is-invalid]="form.hasError('mismatch') && form.controls.confirmPassword.touched" />
                <div class="invalid-feedback">Passwords do not match.</div>
              </div>
            </div>
            <button class="btn btn-primary w-100" type="submit" [disabled]="loading">
              <span *ngIf="loading" class="spinner-border spinner-border-sm me-2"></span>Register
            </button>
          </form>
          <p class="mt-3 mb-0 small">Already have an account? <a routerLink="/login">Log in</a></p>
        </div>
      </div>
    </div>`
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  loading = false;
  error: string | null = null;
  readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.pattern(/^\+?[0-9]{7,15}$/)],
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
      confirmPassword: ['', Validators.required]
    },
    { validators: passwordsMatch }
  );

  invalid(name: 'fullName' | 'email' | 'phone' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.error = null;
    const { fullName, email, phone, password } = this.form.getRawValue();
    this.auth.register({ fullName, email, password, phone: phone || undefined }).subscribe({
      next: () => this.router.navigate(['/medicines']),
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }
}
