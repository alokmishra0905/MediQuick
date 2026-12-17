import { CurrencyPipe, DatePipe, NgClass, NgFor, NgIf } from '@angular/common';
import { Component, Input, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService, OrderService } from '../../core/api.services';
import { Order } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ORDER_STEPS, getErrorMessage, statusLabel } from '../../core/utils';
import { AlertComponent, LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-order-tracking',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, RouterLink, CurrencyPipe, DatePipe, LoadingComponent, AlertComponent, StatusBadgeComponent],
  template: `
    <a routerLink="/orders" class="small">&larr; All orders</a>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div *ngIf="order as o" class="mt-3">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-3">
        <h1 class="h3 mb-0">Order {{ o.orderNumber }}</h1>
        <mq-status-badge [status]="o.status" />
      </div>

      <section class="card p-3 mb-3" aria-label="Delivery progress">
        <div *ngIf="o.status === 'Cancelled'" class="alert alert-danger mb-0">This order was cancelled. Reserved stock has been released.</div>
        <ol *ngIf="o.status !== 'Cancelled'" class="d-flex list-unstyled mb-0">
          <li *ngFor="let s of steps; let i = index" class="mq-step" [ngClass]="{ done: i < current, current: i === current }">
            <div class="dot">{{ i < current ? 'âœ“' : i + 1 }}</div>
            <div class="small">{{ label(s) }}</div>
          </li>
        </ol>
      </section>

      <div class="row g-3">
        <div class="col-lg-8">
          <div class="card p-3 table-responsive">
            <table class="table mb-0">
              <caption class="visually-hidden">Items in this order</caption>
              <thead><tr><th>Medicine</th><th>Price</th><th>Qty</th><th class="text-end">Total</th></tr></thead>
              <tbody>
                <tr *ngFor="let i of o.items">
                  <td><img class="mq-thumb me-2" [src]="i.imageUrl || 'assets/medicines/tablet-blue.svg'" alt="" />{{ i.medicineName }}</td>
                  <td>{{ i.unitPrice | currency:'INR':'symbol':'1.2-2' }}</td><td>{{ i.quantity }}</td><td class="text-end">{{ i.lineTotal | currency:'INR':'symbol':'1.2-2' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="card p-3">
            <div class="d-flex justify-content-between"><span>Subtotal</span><span>{{ o.subTotal | currency:'INR':'symbol':'1.2-2' }}</span></div>
            <div class="d-flex justify-content-between text-success" *ngIf="o.discount > 0"><span>Discount</span><span>-{{ o.discount | currency:'INR':'symbol':'1.2-2' }}</span></div>
            <div class="d-flex justify-content-between fw-bold fs-5"><span>Total</span><span>{{ o.total | currency:'INR':'symbol':'1.2-2' }}</span></div>
            <hr />
            <div class="small">Payment: {{ label(o.paymentMethod) }} <mq-status-badge [status]="o.paymentStatus" /></div>
            <div class="small mt-1">Placed: {{ o.createdAt | date:'medium' }}</div>
            <div class="small mt-1">Ship to: {{ o.shippingAddress }}</div>
            <div class="small mt-1" *ngIf="o.loyaltyPointsEarned > 0">Loyalty points earned: {{ o.loyaltyPointsEarned }}</div>
            <div class="d-grid gap-2 mt-3">
              <button class="btn btn-outline-secondary btn-sm" (click)="load()">Refresh status</button>
              <button class="btn btn-outline-primary btn-sm" (click)="reorder()">Reorder</button>
              <button *ngIf="o.canCancel" class="btn btn-outline-danger btn-sm" (click)="cancel()">Cancel order</button>
            </div>
          </div>
        </div>
      </div>
    </div>`
})
export class OrderTrackingComponent implements OnInit {
  @Input() id!: string;

  private readonly service = inject(OrderService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly steps = ORDER_STEPS;
  order: Order | null = null;
  loading = true;
  error: string | null = null;

  get current(): number { return this.order ? ORDER_STEPS.indexOf(this.order.status) : 0; }
  label(value: string): string { return statusLabel(value); }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.get(Number(this.id)).subscribe({
      next: (o) => { this.order = o; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  cancel(): void {
    if (!this.order || !confirm('Cancel this order?')) return;
    this.service.cancel(this.order.id).subscribe({
      next: (o) => { this.order = o; this.toast.success('Order cancelled.'); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }

  reorder(): void {
    if (!this.order) return;
    this.service.reorder(this.order.id).subscribe({
      next: (r) => { this.cart.get().subscribe(); this.toast.success(`${r.addedCount} item(s) added to your cart.`); this.router.navigate(['/cart']); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
