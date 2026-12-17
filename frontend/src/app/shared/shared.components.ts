import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Medicine, SalesPoint } from '../core/models';
import { statusLabel } from '../core/utils';

/** Reusable loading indicator (Module 14: reusable components). */
@Component({
  selector: 'mq-loading',
  standalone: true,
  template: `
    <div class="text-center py-5" role="status" aria-live="polite">
      <div class="spinner-border text-primary" aria-hidden="true"></div>
      <div class="mt-2 text-muted">{{ text }}</div>
    </div>`
})
export class LoadingComponent {
  @Input() text = 'Loading...';
}

/** Reusable error/info message with optional retry button. */
@Component({
  selector: 'mq-alert',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="message" class="alert d-flex justify-content-between align-items-center" [ngClass]="'alert-' + kind" role="alert">
      <span>{{ message }}</span>
      <button *ngIf="retry.observed" type="button" class="btn btn-sm btn-outline-secondary ms-3" (click)="retry.emit()">Try again</button>
    </div>`
})
export class AlertComponent {
  @Input() message: string | null = '';
  @Input() kind: 'danger' | 'success' | 'info' | 'warning' = 'danger';
  @Output() retry = new EventEmitter<void>();
}

/** Coloured badge for order / prescription / payment status. */
@Component({
  selector: 'mq-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `<span class="badge rounded-pill" [ngClass]="cssClass">{{ label }}</span>`
})
export class StatusBadgeComponent {
  @Input({ required: true }) status = '';

  get label(): string { return statusLabel(this.status); }
  get cssClass(): string {
    switch (this.status) {
      case 'Delivered': case 'Approved': case 'Paid': return 'text-bg-success';
      case 'Cancelled': case 'Rejected': case 'Failed': return 'text-bg-danger';
      case 'Pending': return 'text-bg-warning';
      case 'Refunded': return 'text-bg-secondary';
      default: return 'text-bg-info';
    }
  }
}

/** Medicine card used in the catalogue and on the home page. */
@Component({
  selector: 'mq-medicine-card',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe],
  template: `
    <article class="card h-100 mq-card">
      <a [routerLink]="['/medicines', medicine.id]" class="mq-card-img">
        <img [src]="medicine.imageUrl || 'assets/medicines/tablet-blue.svg'" [alt]="medicine.name" class="card-img-top" loading="lazy" />
      </a>
      <div class="card-body d-flex flex-column">
        <div class="small text-muted">{{ medicine.categoryName }}</div>
        <h3 class="h6 card-title mb-1"><a [routerLink]="['/medicines', medicine.id]" class="text-decoration-none text-dark">{{ medicine.name }}</a></h3>
        <div class="small text-muted mb-2">{{ medicine.dosage }} &middot; {{ medicine.manufacturer }}</div>
        <div class="mb-2">
          <span *ngIf="medicine.requiresPrescription" class="badge text-bg-warning me-1">Rx required</span>
          <span *ngIf="medicine.stockQuantity === 0" class="badge text-bg-secondary">Out of stock</span>
          <span *ngIf="medicine.stockQuantity > 0 && medicine.isLowStock" class="badge text-bg-danger">Only {{ medicine.stockQuantity }} left</span>
        </div>
        <div class="mt-auto d-flex justify-content-between align-items-center">
          <strong class="fs-5 text-primary">{{ medicine.price | currency:'INR':'symbol':'1.2-2' }}</strong>
          <button type="button" class="btn btn-sm btn-primary" [disabled]="medicine.stockQuantity === 0" (click)="add.emit(medicine)">Add to cart</button>
        </div>
      </div>
    </article>`
})
export class MedicineCardComponent {
  @Input({ required: true }) medicine!: Medicine;
  @Output() add = new EventEmitter<Medicine>();
}

/** Simple responsive SVG bar chart (no chart library needed). */
@Component({
  selector: 'mq-bar-chart',
  standalone: true,
  imports: [CommonModule, DatePipe, CurrencyPipe],
  template: `
    <figure class="mb-0">
      <div class="d-flex align-items-end gap-2 mq-chart" role="img" [attr.aria-label]="title">
        <div *ngFor="let p of points" class="flex-fill text-center" [title]="p.label + ': ' + (p.revenue | currency:'INR':'symbol':'1.2-2') + ' (' + p.orders + ' orders)'">
          <div class="small text-muted">{{ p.revenue | currency:'INR':'symbol':'1.2-2' }}</div>
          <div class="mq-bar" [style.height.px]="barHeight(p.revenue)"></div>
          <div class="small mt-1">{{ p.label | date:'dd MMM' }}</div>
        </div>
      </div>
      <figcaption class="visually-hidden">{{ title }}</figcaption>
    </figure>`
})
export class BarChartComponent {
  @Input() points: SalesPoint[] = [];
  @Input() title = 'Sales chart';

  barHeight(value: number): number {
    const max = Math.max(...this.points.map((p) => p.revenue), 1);
    return Math.max(4, Math.round((value / max) * 140));
  }
}
