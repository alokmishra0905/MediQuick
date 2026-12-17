import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/api.services';
import { AdminDashboard } from '../../core/models';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, BarChartComponent, LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-admin-dashboard',
  standalone: true,
  imports: [NgIf, NgFor, RouterLink, CurrencyPipe, DatePipe, LoadingComponent, AlertComponent, BarChartComponent, StatusBadgeComponent],
  template: `
    <h1 class="h3 mb-3">Admin dashboard</h1>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <ng-container *ngIf="data as d">
      <div class="row g-3 mb-4">
        <div class="col-6 col-lg-3"><div class="card p-3 mq-stat"><div class="small text-muted">Total customers</div><div class="value">{{ d.totalCustomers }}</div></div></div>
        <div class="col-6 col-lg-3"><div class="card p-3 mq-stat"><div class="small text-muted">Total medicines</div><div class="value">{{ d.totalMedicines }}</div></div></div>
        <div class="col-6 col-lg-3"><div class="card p-3 mq-stat"><div class="small text-muted">Total orders</div><div class="value">{{ d.totalOrders }}</div></div></div>
        <div class="col-6 col-lg-3"><div class="card p-3 mq-stat"><div class="small text-muted">Pending orders</div><div class="value">{{ d.pendingOrders }}</div></div></div>
        <div class="col-6 col-lg-3"><div class="card p-3 mq-stat"><div class="small text-muted">Low-stock medicines</div><div class="value text-danger">{{ d.lowStockCount }}</div></div></div>
        <div class="col-6 col-lg-3"><div class="card p-3 mq-stat"><div class="small text-muted">Expiring within 90 days</div><div class="value">{{ d.expiringSoonCount }}</div></div></div>
        <div class="col-12 col-lg-6"><div class="card p-3 mq-stat"><div class="small text-muted">Total sales (excluding cancelled)</div><div class="value">{{ d.totalSales | currency:'INR':'symbol':'1.2-2' }}</div></div></div>
      </div>
      <div class="row g-3">
        <div class="col-lg-7"><div class="card p-3"><h2 class="h5">Sales - last 7 days</h2><mq-bar-chart [points]="d.salesLast7Days" title="Sales in the last 7 days" /></div></div>
        <div class="col-lg-5">
          <div class="card p-3 h-100">
            <h2 class="h5">Low-stock medicines</h2>
            <p *ngIf="d.lowStockMedicines.length === 0" class="text-muted small mb-0">All medicines are well stocked.</p>
            <ul class="list-group list-group-flush">
              <li *ngFor="let m of d.lowStockMedicines" class="list-group-item d-flex justify-content-between px-0">
                <span>{{ m.name }}</span><span class="badge text-bg-danger">{{ m.stockQuantity }} left</span>
              </li>
            </ul>
            <a routerLink="/admin/inventory" class="btn btn-sm btn-outline-primary mt-2 align-self-start">Manage inventory</a>
          </div>
        </div>
        <div class="col-12">
          <div class="card p-3 table-responsive">
            <h2 class="h5">Recent orders</h2>
            <table class="table mb-0">
              <caption class="visually-hidden">Most recent orders</caption>
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th class="text-end">Total</th></tr></thead>
              <tbody>
                <tr *ngFor="let o of d.recentOrders"><td>{{ o.orderNumber }}</td><td>{{ o.customerName }}</td><td>{{ o.createdAt | date:'short' }}</td><td><mq-status-badge [status]="o.status" /></td><td class="text-end">{{ o.total | currency:'INR':'symbol':'1.2-2' }}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ng-container>`
})
export class AdminDashboardComponent implements OnInit {
  private readonly service = inject(AdminService);
  data: AdminDashboard | null = null;
  loading = true;
  error: string | null = null;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.adminDashboard().subscribe({
      next: (d) => { this.data = d; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }
}
