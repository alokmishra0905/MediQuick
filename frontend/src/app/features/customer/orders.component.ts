import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService, OrderService } from '../../core/api.services';
import { Order } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-orders',
  standalone: true,
  imports: [NgIf, NgFor, RouterLink, CurrencyPipe, DatePipe, LoadingComponent, AlertComponent, StatusBadgeComponent],
  template: `
    <h1 class="h3 mb-3">My orders</h1>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div *ngIf="!loading && orders.length === 0 && !error" class="card p-5 text-center">
      <p>You have not placed any orders yet.</p>
      <div><a routerLink="/medicines" class="btn btn-primary">Start shopping</a></div>
    </div>
    <div *ngFor="let o of orders" class="card p-3 mb-3">
      <div class="d-flex flex-wrap justify-content-between gap-2">
        <div>
          <a [routerLink]="['/orders', o.id]" class="fw-bold text-decoration-none">{{ o.orderNumber }}</a>
          <div class="small text-muted">{{ o.createdAt | date:'medium' }} &middot; {{ o.items.length }} item(s)</div>
        </div>
        <div class="text-end"><mq-status-badge [status]="o.status" /><div class="fw-bold mt-1">{{ o.total | currency:'INR':'symbol':'1.2-2' }}</div></div>
      </div>
      <div class="mt-2 d-flex flex-wrap gap-2">
        <a class="btn btn-sm btn-primary" [routerLink]="['/orders', o.id]">Track order</a>
        <button class="btn btn-sm btn-outline-primary" (click)="reorder(o)">Reorder</button>
        <button *ngIf="o.canCancel" class="btn btn-sm btn-outline-danger" (click)="cancel(o)">Cancel order</button>
      </div>
    </div>`
})
export class OrdersComponent implements OnInit {
  private readonly service = inject(OrderService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  orders: Order[] = [];
  loading = true;
  error: string | null = null;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.mine().subscribe({
      next: (o) => { this.orders = o; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  cancel(order: Order): void {
    if (!confirm(`Cancel order ${order.orderNumber}?`)) return;
    this.service.cancel(order.id).subscribe({
      next: () => { this.toast.success('Order cancelled.'); this.load(); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }

  reorder(order: Order): void {
    this.service.reorder(order.id).subscribe({
      next: (r) => {
        this.cart.get().subscribe();
        this.toast.success(`${r.addedCount} item(s) added to your cart.` + (r.skipped.length ? ` Skipped: ${r.skipped.join(', ')}.` : ''));
        this.router.navigate(['/cart']);
      },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
