import { CurrencyPipe, DatePipe, NgIf } from '@angular/common';
import { Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/api.services';
import { CartActions } from '../../core/cart-actions';
import { Medicine } from '../../core/models';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-medicine-detail',
  standalone: true,
  imports: [NgIf, FormsModule, RouterLink, CurrencyPipe, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <a routerLink="/medicines" class="small">&larr; Back to medicines</a>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <article *ngIf="medicine as m" class="card p-4 mt-3">
      <div class="row g-4">
        <div class="col-md-4 text-center">
          <img [src]="m.imageUrl || 'assets/medicines/tablet-blue.svg'" [alt]="m.name" class="img-fluid rounded" style="max-height:260px" />
        </div>
        <div class="col-md-8">
          <span class="badge text-bg-light">{{ m.categoryName }}</span>
          <span *ngIf="m.requiresPrescription" class="badge text-bg-warning ms-1">Prescription required</span>
          <h1 class="h3 mt-2">{{ m.name }}</h1>
          <p class="text-muted">{{ m.description }}</p>
          <dl class="row small">
            <dt class="col-sm-3">Manufacturer</dt><dd class="col-sm-9">{{ m.manufacturer }}</dd>
            <dt class="col-sm-3">Dosage form</dt><dd class="col-sm-9">{{ m.dosage }}</dd>
            <dt class="col-sm-3">Expiry date</dt><dd class="col-sm-9">{{ m.expiryDate | date:'mediumDate' }}</dd>
            <dt class="col-sm-3">Availability</dt>
            <dd class="col-sm-9">
              <span *ngIf="m.stockQuantity === 0" class="text-danger">Out of stock</span>
              <span *ngIf="m.stockQuantity > 0" [class.text-danger]="m.isLowStock" [class.text-success]="!m.isLowStock">
                {{ m.isLowStock ? 'Low stock - only ' + m.stockQuantity + ' left' : 'In stock' }}
              </span>
            </dd>
          </dl>
          <p *ngIf="m.requiresPrescription" class="alert alert-warning small">
            This medicine needs an approved prescription. Upload one on the <a routerLink="/prescriptions">prescriptions page</a> before checkout.
          </p>
          <div class="d-flex align-items-center gap-3">
            <span class="fs-3 fw-bold text-primary">{{ m.price | currency:'INR':'symbol':'1.2-2' }}</span>
            <label for="qty" class="visually-hidden">Quantity</label>
            <input id="qty" type="number" min="1" [max]="m.stockQuantity" class="form-control" style="width:90px" [(ngModel)]="quantity" />
            <button class="btn btn-primary" [disabled]="m.stockQuantity === 0 || quantity < 1" (click)="actions.add(m, quantity)">Add to cart</button>
          </div>
        </div>
      </div>
    </article>`
})
export class MedicineDetailComponent implements OnInit {
  @Input() id!: string;

  private readonly catalog = inject(CatalogService);
  readonly actions = inject(CartActions);

  medicine: Medicine | null = null;
  quantity = 1;
  loading = true;
  error: string | null = null;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.catalog.get(Number(this.id)).subscribe({
      next: (m) => { this.medicine = m; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }
}
