import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService } from '../../core/api.services';
import { SalesPoint } from '../../core/models';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, BarChartComponent, LoadingComponent } from '../../shared/shared.components';

const iso = (d: Date) => d.toISOString().substring(0, 10);

@Component({
  selector: 'mq-admin-reports',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, CurrencyPipe, DatePipe, LoadingComponent, AlertComponent, BarChartComponent],
  template: `
    <h1 class="h3 mb-3">Sales reports</h1>
    <form class="card p-3 mb-3" [formGroup]="form" (ngSubmit)="load()">
      <div class="row g-2 align-items-end">
        <div class="col-md-4"><label for="from" class="form-label">From</label><input id="from" type="date" class="form-control" formControlName="from" /></div>
        <div class="col-md-4"><label for="to" class="form-label">To</label><input id="to" type="date" class="form-control" formControlName="to" /></div>
        <div class="col-md-4"><button class="btn btn-primary w-100" [disabled]="form.invalid">Run report</button></div>
      </div>
    </form>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <ng-container *ngIf="!loading && points.length">
      <div class="row g-3 mb-3">
        <div class="col-md-4"><div class="card p-3 mq-stat"><div class="small text-muted">Revenue</div><div class="value">{{ totalRevenue | currency:'INR':'symbol':'1.2-2' }}</div></div></div>
        <div class="col-md-4"><div class="card p-3 mq-stat"><div class="small text-muted">Orders</div><div class="value">{{ totalOrders }}</div></div></div>
        <div class="col-md-4"><div class="card p-3 mq-stat"><div class="small text-muted">Average order value</div><div class="value">{{ (totalOrders ? totalRevenue / totalOrders : 0) | currency:'INR':'symbol':'1.2-2' }}</div></div></div>
      </div>
      <div class="card p-3 mb-3" *ngIf="points.length <= 14"><mq-bar-chart [points]="points" title="Revenue per day" /></div>
      <div class="card p-3 table-responsive">
        <table class="table mb-0"><caption class="visually-hidden">Sales per day</caption>
          <thead><tr><th>Date</th><th>Orders</th><th class="text-end">Revenue</th></tr></thead>
          <tbody><tr *ngFor="let p of points"><td>{{ p.label | date:'mediumDate' }}</td><td>{{ p.orders }}</td><td class="text-end">{{ p.revenue | currency:'INR':'symbol':'1.2-2' }}</td></tr></tbody>
        </table>
      </div>
    </ng-container>`
})
export class AdminReportsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(AdminService);

  points: SalesPoint[] = [];
  loading = false;
  error: string | null = null;
  readonly form = this.fb.nonNullable.group({
    from: [iso(new Date(Date.now() - 6 * 86_400_000)), Validators.required],
    to: [iso(new Date()), Validators.required]
  });

  get totalRevenue(): number { return this.points.reduce((s, p) => s + p.revenue, 0); }
  get totalOrders(): number { return this.points.reduce((s, p) => s + p.orders, 0); }

  ngOnInit(): void { this.load(); }

  load(): void {
    const { from, to } = this.form.getRawValue();
    if (from > to) { this.error = '"From" must be on or before "To".'; return; }
    this.loading = true;
    this.error = null;
    this.service.salesReport(from, to).subscribe({
      next: (p) => { this.points = p; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }
}
