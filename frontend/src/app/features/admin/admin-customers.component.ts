import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { AdminService } from '../../core/api.services';
import { User } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-admin-customers',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h1 class="h3 mb-0">Customers</h1>
      <div><label class="visually-hidden" for="cs">Search customers</label><input id="cs" class="form-control" placeholder="Search name or email" [formControl]="search" /></div>
    </div>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div class="card p-3 table-responsive" *ngIf="!loading">
      <table class="table mb-0">
        <caption class="visually-hidden">Customer accounts</caption>
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Points</th><th>Joined</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let u of items"><td>{{ u.fullName }}</td><td>{{ u.email }}</td><td>{{ u.phone || '-' }}</td><td>{{ u.loyaltyPoints }}</td><td>{{ u.createdAt | date:'mediumDate' }}</td>
            <td><span class="badge" [class.text-bg-success]="u.isActive" [class.text-bg-secondary]="!u.isActive">{{ u.isActive ? 'Active' : 'Deactivated' }}</span></td>
            <td class="text-end"><button class="btn btn-sm" [class.btn-outline-danger]="u.isActive" [class.btn-outline-success]="!u.isActive" (click)="toggle(u)">{{ u.isActive ? 'Deactivate' : 'Activate' }}</button></td></tr>
          <tr *ngIf="items.length === 0"><td colspan="7" class="text-center text-muted">No customers found.</td></tr>
        </tbody>
      </table>
    </div>`
})
export class AdminCustomersComponent implements OnInit {
  private readonly service = inject(AdminService);
  private readonly toast = inject(ToastService);

  readonly search = new FormControl('', { nonNullable: true });
  items: User[] = [];
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged()).subscribe(() => this.load());
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.customers(this.search.value).subscribe({
      next: (u) => { this.items = u; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  toggle(u: User): void {
    this.service.setCustomerActive(u.id, !u.isActive).subscribe({
      next: (updated) => { this.items = this.items.map((x) => (x.id === updated.id ? updated : x)); this.toast.success(`${updated.fullName} is now ${updated.isActive ? 'active' : 'deactivated'}.`); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
