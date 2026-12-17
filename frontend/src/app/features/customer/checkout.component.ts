import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { AdminService, CartService, OrderService, PrescriptionService } from '../../core/api.services';
import { Cart, CouponValidation, Prescription, User } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-checkout',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, RouterLink, CurrencyPipe, LoadingComponent, AlertComponent],
  template: `
    <h1 class="h3 mb-3">Checkout</h1>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="loadError" (retry)="load()" />
    <div *ngIf="cart && cart.items.length === 0 && !loading" class="card p-4 text-center">
      Your cart is empty. <a routerLink="/medicines">Browse medicines</a>
    </div>

    <form *ngIf="cart && cart.items.length > 0 && !loading" [formGroup]="form" (ngSubmit)="place()" class="row g-4" novalidate>
      <div class="col-lg-7">
        <section class="card p-3 mb-3">
          <h2 class="h5">Delivery address</h2>
          <label for="address" class="visually-hidden">Delivery address</label>
          <textarea id="address" rows="3" class="form-control" formControlName="shippingAddress"
                    [class.is-invalid]="form.controls.shippingAddress.invalid && form.controls.shippingAddress.touched"></textarea>
          <div class="invalid-feedback">Please enter your full delivery address (at least 5 characters).</div>
        </section>

        <section *ngIf="cart.requiresPrescription" class="card p-3 mb-3">
          <h2 class="h5">Prescription</h2>
          <p class="small text-muted">Your cart has prescription-only medicines. Select an approved prescription.</p>
          <ng-container *ngIf="approved.length > 0; else noRx">
            <select class="form-select" formControlName="prescriptionId" aria-label="Approved prescription">
              <option [ngValue]="null">Select a prescription...</option>
              <option *ngFor="let p of approved" [ngValue]="p.id">#{{ p.id }} - {{ p.patientName }} (Dr. {{ p.doctorName }})</option>
            </select>
          </ng-container>
          <ng-template #noRx>
            <div class="alert alert-warning mb-0">You have no approved prescription yet. <a routerLink="/prescriptions">Upload one</a> and wait for the pharmacist to approve it.</div>
          </ng-template>
        </section>

        <section class="card p-3 mb-3">
          <h2 class="h5">Payment (simulated)</h2>
          <div class="form-check">
            <input class="form-check-input" type="radio" id="cod" value="CashOnDelivery" formControlName="paymentMethod" />
            <label class="form-check-label" for="cod">Cash on delivery</label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" id="online" value="Online" formControlName="paymentMethod" />
            <label class="form-check-label" for="online">Online payment (mock - no real money is charged)</label>
          </div>
          <div *ngIf="form.controls.paymentMethod.value === 'Online'" class="form-check mt-2 ms-3">
            <input class="form-check-input" type="checkbox" id="fail" formControlName="simulatePaymentFailure" />
            <label class="form-check-label small" for="fail">Demo: make this mock payment fail</label>
          </div>
        </section>

        <section class="card p-3">
          <h2 class="h5">Discounts</h2>
          <div class="input-group mb-2">
            <input class="form-control" placeholder="Coupon code (try WELCOME10)" formControlName="couponCode" aria-label="Coupon code" />
            <button class="btn btn-outline-primary" type="button" (click)="applyCoupon()" [disabled]="!form.controls.couponCode.value">Apply</button>
          </div>
          <div *ngIf="coupon" class="small text-success">{{ coupon.message }} (-{{ coupon.discountAmount | currency:'INR':'symbol':'1.2-2' }})</div>
          <div *ngIf="couponError" class="small text-danger">{{ couponError }}</div>
          <div class="form-check mt-2" *ngIf="(user?.loyaltyPoints ?? 0) > 0">
            <input class="form-check-input" type="checkbox" id="points" formControlName="useLoyaltyPoints" />
            <label class="form-check-label" for="points">Use loyalty points (you have {{ user?.loyaltyPoints }}; up to 20% of the subtotal)</label>
          </div>
        </section>
      </div>

      <div class="col-lg-5">
        <aside class="card p-3">
          <h2 class="h5">Summary</h2>
          <ul class="list-unstyled small">
            <li *ngFor="let i of cart.items" class="d-flex justify-content-between"><span>{{ i.name }} &times; {{ i.quantity }}</span><span>{{ i.lineTotal | currency:'INR':'symbol':'1.2-2' }}</span></li>
          </ul>
          <hr />
          <div class="d-flex justify-content-between"><span>Subtotal</span><span>{{ cart.subTotal | currency:'INR':'symbol':'1.2-2' }}</span></div>
          <div class="d-flex justify-content-between text-success" *ngIf="estimatedDiscount > 0"><span>Estimated discount</span><span>-{{ estimatedDiscount | currency:'INR':'symbol':'1.2-2' }}</span></div>
          <div class="d-flex justify-content-between fw-bold fs-5 mt-2"><span>Estimated total</span><span>{{ cart.subTotal - estimatedDiscount | currency:'INR':'symbol':'1.2-2' }}</span></div>
          <mq-alert [message]="error" />
          <button class="btn btn-primary w-100 mt-3" type="submit" [disabled]="placing || (cart.requiresPrescription && !form.controls.prescriptionId.value)">
            <span *ngIf="placing" class="spinner-border spinner-border-sm me-2"></span>Place order
          </button>
          <p class="small text-muted mt-2 mb-0">The final price is calculated by the server when the order is placed.</p>
        </aside>
      </div>
    </form>`
})
export class CheckoutComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cartService = inject(CartService);
  private readonly orders = inject(OrderService);
  private readonly prescriptions = inject(PrescriptionService);
  private readonly users = inject(AdminService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  cart: Cart | null = null;
  approved: Prescription[] = [];
  user: User | null = null;
  coupon: CouponValidation | null = null;
  couponError: string | null = null;
  loading = true;
  placing = false;
  loadError: string | null = null;
  error: string | null = null;

  readonly form = this.fb.nonNullable.group({
    shippingAddress: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    paymentMethod: ['CashOnDelivery' as 'CashOnDelivery' | 'Online'],
    prescriptionId: [null as number | null],
    couponCode: [''],
    useLoyaltyPoints: [false],
    simulatePaymentFailure: [false]
  });

  get estimatedDiscount(): number {
    if (!this.cart) return 0;
    const sub = this.cart.subTotal;
    const couponPart = this.coupon ? this.coupon.discountAmount : 0;
    const pointsPart = this.form.controls.useLoyaltyPoints.value ? Math.min(this.user?.loyaltyPoints ?? 0, Math.floor(sub * 0.2)) : 0;
    return Math.min(sub, couponPart + pointsPart);
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.loadError = null;
    forkJoin({ cart: this.cartService.get(), rx: this.prescriptions.mine(), user: this.users.profile() }).subscribe({
      next: ({ cart, rx, user }) => {
        this.cart = cart;
        this.approved = rx.filter((p) => p.status === 'Approved');
        this.user = user;
        this.form.patchValue({ shippingAddress: user.address ?? '', prescriptionId: this.approved.length === 1 ? this.approved[0].id : null });
        this.loading = false;
      },
      error: (e) => { this.loadError = getErrorMessage(e); this.loading = false; }
    });
  }

  applyCoupon(): void {
    this.coupon = null;
    this.couponError = null;
    this.cartService.validateCoupon(this.form.controls.couponCode.value, this.cart?.subTotal ?? 0).subscribe({
      next: (c) => (this.coupon = c),
      error: (e) => (this.couponError = getErrorMessage(e))
    });
  }

  place(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.placing = true;
    this.error = null;
    const v = this.form.getRawValue();
    this.orders.place({
      shippingAddress: v.shippingAddress,
      paymentMethod: v.paymentMethod,
      prescriptionId: this.cart?.requiresPrescription ? v.prescriptionId : null,
      couponCode: this.coupon ? v.couponCode : null,
      useLoyaltyPoints: v.useLoyaltyPoints,
      simulatePaymentFailure: v.paymentMethod === 'Online' && v.simulatePaymentFailure
    }).subscribe({
      next: (order) => {
        this.cartService.reset();
        this.toast.success(`Order ${order.orderNumber} placed!`);
        this.router.navigate(['/orders', order.id]);
      },
      error: (e) => { this.error = getErrorMessage(e); this.placing = false; }
    });
  }
}
