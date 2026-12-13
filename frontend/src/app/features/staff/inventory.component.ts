import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CatalogService } from '../../core/api.services';
import { Medicine } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

/** Shared by Admin (inventory management) and Pharmacist (availability + stock). */
@Component({
  selector: 'mq-inventory',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h1 class="h3 mb-0">Inventory &amp; availability</h1>
      <div class="form-check form-switch"><input id="lowonly" class="form-check-input" type="checkbox" [(ngModel)]="lowOnly" /><label class="form-check-label" for="lowonly">Show only low stock / expiring</label></div>
    </div>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div class="card p-3 table-responsive" *ngIf="!loading">
      <table class="table align-middle mb-0">
        <caption class="visually-hidden">Medicine stock levels</caption>
        <thead><tr><th>Medicine</th><th>Stock</th><th style="width:210px">Set stock</th><th>Expiry</th><th>Available to customers</th></tr></thead>
        <tbody>
          <tr *ngFor="let m of visible">
            <td>{{ m.name }}<div class="small text-muted">{{ m.categoryName }}</div></td>
            <td><span class="badge" [class.text-bg-danger]="m.isLowStock" [class.text-bg-success]="!m.isLowStock">{{ m.stockQuantity }}</span><div class="small text-muted" *ngIf="m.isLowStock">alert at {{ m.lowStockThreshold }}</div></td>
            <td>
              <div class="input-group input-group-sm">
                <input type="number" min="0" class="form-control" [attr.aria-label]="'New stock for ' + m.name" [(ngModel)]="edits[m.id]" />
                <button class="btn btn-outline-primary" [disabled]="edits[m.id] === m.stockQuantity || edits[m.id] < 0" (click)="saveStock(m)">Update</button>
              </div>
            </td>
            <td [class.text-danger]="m.isExpired || soon(m)">{{ m.expiryDate | date:'mediumDate' }}<span *ngIf="m.isExpired"> (expired)</span><span *ngIf="!m.isExpired && soon(m)"> (soon)</span></td>
            <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" [id]="'av' + m.id" [checked]="m.isActive" (change)="toggle(m)" /><label class="form-check-label" [for]="'av' + m.id">{{ m.isActive ? 'Visible' : 'Hidden' }}</label></div></td>
          </tr>
        </tbody>
      </table>
    </div>`
})
export class InventoryComponent implements OnInit {
  private readonly service = inject(CatalogService);
  private readonly toast = inject(ToastService);

  items: Medicine[] = [];
  edits: Record<number, number> = {};
  loading = true;
  lowOnly = false;
  error: string | null = null;

  get visible(): Medicine[] { return this.lowOnly ? this.items.filter((m) => m.isLowStock || m.isExpired || this.soon(m)) : this.items; }

  ngOnInit(): void { this.load(); }

  soon(m: Medicine): boolean {
    const days = (new Date(m.expiryDate).getTime() - Date.now()) / 86_400_000;
    return days > 0 && days <= 90;
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.search({ includeInactive: true, pageSize: 100, sort: 'stock' }).subscribe({
      next: (r) => { this.items = r.items; this.edits = Object.fromEntries(r.items.map((m) => [m.id, m.stockQuantity])); this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  private replace(updated: Medicine): void {
    this.items = this.items.map((m) => (m.id === updated.id ? updated : m));
    this.edits[updated.id] = updated.stockQuantity;
  }

  saveStock(m: Medicine): void {
    this.service.updateStock(m.id, Number(this.edits[m.id])).subscribe({
      next: (u) => { this.replace(u); this.toast.success(`Stock for ${u.name} updated.`); },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }

  toggle(m: Medicine): void {
    this.service.setAvailability(m.id, !m.isActive).subscribe({
      next: (u) => { this.replace(u); this.toast.success(`${u.name} is now ${u.isActive ? 'visible' : 'hidden'}.`); },
      error: (e) => { this.toast.error(getErrorMessage(e)); this.load(); }
    });
  }
}
