import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PrescriptionService } from '../../core/api.services';
import { AuthService } from '../../core/auth.service';
import { Prescription, PrescriptionStatus } from '../../core/models';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

/** Prescription queue (pharmacist) and read-only prescription list (admin). */
@Component({
  selector: 'mq-staff-prescriptions',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor, RouterLink, DatePipe, LoadingComponent, AlertComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h1 class="h3 mb-0">{{ isPharmacist ? 'Prescription queue' : 'Prescriptions' }}</h1>
      <div><label for="st" class="visually-hidden">Status</label>
        <select id="st" class="form-select" [(ngModel)]="status" (ngModelChange)="load()">
          <option value="">All</option><option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option>
        </select></div>
    </div>
    <p *ngIf="!isPharmacist" class="small text-muted">Admins can view prescriptions. Only pharmacists can approve or reject them.</p>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div *ngIf="!loading && items.length === 0 && !error" class="card p-4 text-center text-muted">No prescriptions found.</div>
    <div class="card p-3 table-responsive" *ngIf="items.length">
      <table class="table align-middle mb-0">
        <caption class="visually-hidden">Prescriptions</caption>
        <thead><tr><th>#</th><th>Customer</th><th>Patient / Doctor</th><th>Uploaded</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let p of items"><td>{{ p.id }}</td><td>{{ p.customerName }}</td><td>{{ p.patientName }}<div class="small text-muted">Dr. {{ p.doctorName }}</div></td><td>{{ p.uploadedAt | date:'short' }}</td><td><mq-status-badge [status]="p.status" /></td>
            <td class="text-end"><a class="btn btn-sm btn-primary" [routerLink]="[base, p.id]">{{ isPharmacist && p.status === 'Pending' ? 'Review' : 'View' }}</a></td></tr>
        </tbody>
      </table>
    </div>`
})
export class StaffPrescriptionsComponent implements OnInit {
  private readonly service = inject(PrescriptionService);
  private readonly auth = inject(AuthService);

  readonly isPharmacist = this.auth.hasRole('Pharmacist');
  readonly base = this.isPharmacist ? '/pharmacist/prescriptions' : '/admin/prescriptions';
  items: Prescription[] = [];
  status: PrescriptionStatus | '' = this.isPharmacist ? 'Pending' : '';
  loading = true;
  error: string | null = null;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.all(this.status).subscribe({
      next: (p) => { this.items = p; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }
}
