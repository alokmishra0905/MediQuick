import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/api.services';
import { PharmacistDashboard } from '../../core/models';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-pharmacist-dashboard',
  standalone: true,
  imports: [NgIf, NgFor, RouterLink, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <h1 class="h3 mb-3">Pharmacist dashboard</h1>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <ng-container *ngIf="data as d">
      <div class="row g-3 mb-4">
        <div class="col-6 col-lg-3"><a routerLink="/pharmacist/prescriptions" class="card p-3 mq-stat text-decoration-none"><div class="small text-muted">Prescriptions to review</div><div class="value">{{ d.pendingPrescriptions }}</div></a></div>
        <div class="col-6 col-lg-3"><a routerLink="/pharmacist/orders" class="card p-3 mq-stat text-decoration-none"><div class="small text-muted">Orders to process</div><div class="value">{{ d.ordersToProcess }}</div></a></div>
        <div class="col-6 col-lg-3"><div class="card p-3 mq-stat"><div class="small text-muted">Prescription orders</div><div class="value">{{ d.prescriptionOrders }}</div></div></div>
        <div class="col-6 col-lg-3"><a routerLink="/pharmacist/inventory" class="card p-3 mq-stat text-decoration-none"><div class="small text-muted">Low-stock medicines</div><div class="value text-danger">{{ d.lowStockCount }}</div></a></div>
      </div>
      <div class="card p-3">
        <h2 class="h5">Oldest pending prescriptions</h2>
        <p *ngIf="d.latestPrescriptions.length === 0" class="text-muted mb-0">The queue is empty. Nice work!</p>
        <ul class="list-group list-group-flush">
          <li *ngFor="let p of d.latestPrescriptions" class="list-group-item d-flex justify-content-between align-items-center px-0">
            <span>#{{ p.id }} - {{ p.patientName }} <span class="small text-muted">({{ p.uploadedAt | date:'short' }})</span></span>
            <a class="btn btn-sm btn-primary" [routerLink]="['/pharmacist/prescriptions', p.id]">Review</a>
          </li>
        </ul>
      </div>
    </ng-container>`
})
export class PharmacistDashboardComponent implements OnInit {
  private readonly service = inject(AdminService);
  data: PharmacistDashboard | null = null;
  loading = true;
  error: string | null = null;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.pharmacistDashboard().subscribe({
      next: (d) => { this.data = d; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }
}
