import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../core/api.services';
import { AuthService } from '../../core/auth.service';
import { Order, OrderStatus } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage, nextOrderStatus, statusLabel } from '../../core/utils';
import { AlertComponent, LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

/** Admin: manage all orders and update delivery status. Pharmacist: move Pending orders to Processing. */
@Component({
  selector: 'mq-staff-orders',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor, RouterLink, CurrencyPipe, DatePipe, LoadingComponent, AlertComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h1 class="h3 mb-0">{{ isAdmin ? 'Manage orders' : 'Order processing' }}</h1>
      <div class="d-flex gap-2 align-items-center">
        <label for="status" class="visually-hidden">Filter by status</label>
        <select id="status" class="form-select" [(ngModel)]="status" (ngModelChange)="load()">
          <option value="">All statuses</option>
          <option *ngFor="let s of statuses" [value]="s">{{ label(s) }}</option>
        </select>
        <div class="form-check text-nowrap"><input id="rxonly" class="form-check-input" type="checkbox" [(ngModel)]="rxOnly" (ngModelChange)="load()" /><label for="rxonly" class="form-check-label">Prescription orders</label></div>
      </div>
    </div>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div *ngIf="!loading && orders.length === 0 && !error" class="card p-4 text-center text-muted">No orders match this filter.</div>
    <div *ngFor="let o of orders" class="card p-3 mb-2">
      <div class="d-flex flex-wrap justify-content-between gap-2">
        <div>
          <strong>{{ o.orderNumber }}</strong> <span *ngIf="o.prescriptionId" class="badge text-bg-warning ms-1">Rx #{{ o.prescriptionId }}</span>
          <div class="small text-muted">{{ o.customerName }} &middot; {{ o.createdAt | date:'short' }} &middot; {{ o.total | currency:'INR':'symbol':'1.2-2' }} &middot; {{ o.paymentMethod }} ({{ o.paymentStatus }})</div>
        </div>
        <div class="d-flex align-items-center gap-2">
          <mq-status-badge [status]="o.status" />
          <button class="btn btn-sm btn-outline-secondary" (click)="expanded[o.id] = !expanded[o.id]">{{ expanded[o.id] ? 'Hide' : 'Details' }}</button>
          <a *ngIf="o.prescriptionId" class="btn btn-sm btn-outline-warning" [routerLink]="[base, 'prescriptions', o.prescriptionId]">Prescription</a>
          <button *ngIf="canAdvance(o)" class="btn btn-sm btn-primary" (click)="advance(o)">Mark {{ label(next(o)!) }}</button>
          <button *ngIf="o.canCancel" class="btn btn-sm btn-outline-danger" (click)="cancel(o)">Cancel</button>
        </div>
      </div>
      <div *ngIf="expanded[o.id]" class="mt-3 small">
        <div class="mb-1">Ship to: {{ o.shippingAddress }}</div>
        <ul class="mb-0"><li *ngFor="let i of o.items">{{ i.medicineName }} &times; {{ i.quantity }} - {{ i.lineTotal | currency:'INR':'symbol':'1.2-2' }}</li></ul>
      </div>
    </div>`
})
export class StaffOrdersComponent implements OnInit {
  private readonly service = inject(OrderService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly statuses: OrderStatus[] = ['Pending', 'Processing', 'Shipped', 'OutForDelivery', 'Delivered', 'Cancelled'];
  readonly isAdmin = this.auth.hasRole('Admin');
  readonly base = this.isAdmin ? '/admin' : '/pharmacist';
  orders: Order[] = [];
  expanded: Record<number, boolean> = {};
  status: OrderStatus | '' = this.isAdmin ? '' : 'Pending';
  rxOnly = false;
  loading = true;
  error: string | null = null;

  label(s: string): string { return statusLabel(s); }
  next(o: Order): OrderStatus | null { return nextOrderStatus(o.status); }
  canAdvance(o: Order): boolean {
    const n = this.next(o);
    return !!n && o.status !== 'Cancelled' && (this.isAdmin || n === 'Processing');
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.all(this.status, this.rxOnly).subscribe({
      next: (o) => { this.orders = o; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  advance(o: Order): void {
    const n = this.next(o);
    if (!n) return;
    this.service.updateStatus(o.id, n).subscribe({
      next: () => { this.toast.success(`Order ${o.orderNumber} is now ${statusLabel(n)}.`); this.load(); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }

  cancel(o: Order): void {
    if (!confirm(`Cancel order ${o.orderNumber}? Stock will be restored.`)) return;
    this.service.cancel(o.id).subscribe({
      next: () => { this.toast.success('Order cancelled.'); this.load(); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
