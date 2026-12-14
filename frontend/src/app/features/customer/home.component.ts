
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/api.services';
import { AuthService } from '../../core/auth.service';
import { Category, Medicine } from '../../core/models';
import {
  AlertComponent,
  LoadingComponent,
  MedicineCardComponent
} from '../../shared/shared.components';

const DEMO_CATEGORIES: Category[] = [
  { id: 1, name: 'Pain Relief', medicineCount: 1 },
  { id: 2, name: 'Allergy', medicineCount: 1 },
  { id: 3, name: 'Vitamins', medicineCount: 1 },
  { id: 4, name: 'Healthcare', medicineCount: 1 }
];

const DEMO_MEDICINES: Medicine[] = [
  {
    id: 101,
    name: 'Paracetamol 500mg',
    description: 'Common pain and fever relief medicine.',
    manufacturer: 'Demo Pharma',
    dosage: '500mg',
    price: 25,
    stockQuantity: 100,
    lowStockThreshold: 10,
    requiresPrescription: false,
    expiryDate: '2028-12-31',
    imageUrl: 'assets/medicines/tablet-blue.svg',
    categoryId: 1,
    categoryName: 'Pain Relief',
    isActive: true,
    isLowStock: false,
    isExpired: false
  },
  {
    id: 102,
    name: 'Cetirizine 10mg',
    description: 'Antihistamine medicine for allergy symptoms.',
    manufacturer: 'Demo Pharma',
    dosage: '10mg',
    price: 35,
    stockQuantity: 80,
    lowStockThreshold: 10,
    requiresPrescription: false,
    expiryDate: '2028-12-31',
    imageUrl: 'assets/medicines/capsule-teal.svg',
    categoryId: 2,
    categoryName: 'Allergy',
    isActive: true,
    isLowStock: false,
    isExpired: false
  },
  {
    id: 103,
    name: 'Vitamin C Tablets',
    description: 'Vitamin C supplement sample product.',
    manufacturer: 'Demo Pharma',
    dosage: '500mg',
    price: 120,
    stockQuantity: 60,
    lowStockThreshold: 10,
    requiresPrescription: false,
    expiryDate: '2028-12-31',
    imageUrl: 'assets/medicines/tablet-blue.svg',
    categoryId: 3,
    categoryName: 'Vitamins',
    isActive: true,
    isLowStock: false,
    isExpired: false
  },
  {
    id: 104,
    name: 'ORS Sachets',
    description: 'Oral rehydration salts demo product.',
    manufacturer: 'Demo Pharma',
    dosage: '21.8g',
    price: 20,
    stockQuantity: 75,
    lowStockThreshold: 10,
    requiresPrescription: false,
    expiryDate: '2028-12-31',
    imageUrl: 'assets/medicines/capsule-teal.svg',
    categoryId: 4,
    categoryName: 'Healthcare',
    isActive: true,
    isLowStock: false,
    isExpired: false
  }
];

@Component({
  selector: 'mq-home',
  standalone: true,
  imports: [
    RouterLink,
    NgFor,
    NgIf,
    CurrencyPipe,
    MedicineCardComponent,
    LoadingComponent,
    AlertComponent
  ],
  template: `
    <section class="mq-hero mb-5">
      <div class="row align-items-center">
        <div class="col-lg-7">
          <h1 class="display-5 fw-bold">
            Your pharmacy, <span class="text-primary">delivered</span>.
          </h1>
          <p class="lead">
            Order everyday medicines, upload prescriptions and track your delivery - all in one place.
          </p>
          <a routerLink="/medicines" class="btn btn-primary btn-lg me-2">
            Browse medicines
          </a>
          <a *ngIf="!auth.isLoggedIn" routerLink="/register"
             class="btn btn-outline-primary btn-lg">
            Create account
          </a>
        </div>

        <div class="col-lg-5 d-none d-lg-block text-center">
          <img src="assets/medicines/capsule-teal.svg"
               width="220" height="220" alt="" />
        </div>
      </div>
    </section>

    <div *ngIf="demoMode" class="alert alert-info mb-4">
      <strong>Demo catalogue:</strong>
      These sample medicines are displayed for project demonstration only.
      Online ordering is not available for these products.
    </div>

    <section class="mb-5" aria-labelledby="cat-title">
      <h2 id="cat-title" class="h4 mb-3">Shop by category</h2>

      <div class="row g-3">
        <div class="col-6 col-md-4 col-lg-2"
             *ngFor="let c of categories">
          <a routerLink="/medicines"
             [queryParams]="{ categoryId: c.id }"
             class="card p-3 text-center text-decoration-none h-100 mq-card">
            <span class="fw-semibold text-dark">{{ c.name }}</span>
            <span class="small text-muted">
              {{ c.medicineCount }} items
            </span>
          </a>
        </div>
      </div>
    </section>

    <section aria-labelledby="featured-title">
      <h2 id="featured-title" class="h4 mb-3">Popular medicines</h2>

      <mq-loading *ngIf="loading" />

      <mq-alert
        *ngIf="error"
        [message]="error"
        (retry)="load()"
      />

      <div class="row g-3">
        <div class="col-sm-6 col-lg-3"
             *ngFor="let m of featured">

          <article *ngIf="demoMode"
                   class="card h-100 mq-card">
            <img
              [src]="m.imageUrl || 'assets/medicines/tablet-blue.svg'"
              [alt]="m.name"
              class="card-img-top p-3"
              style="height: 170px; object-fit: contain;"
            />

            <div class="card-body">
              <div class="small text-muted">
                {{ m.categoryName }}
              </div>

              <h3 class="h6 mt-2">{{ m.name }}</h3>

              <p class="small text-muted">
                {{ m.dosage }} · {{ m.manufacturer }}
              </p>

              <p class="small">
                {{ m.description }}
              </p>

              <strong class="text-primary fs-5">
                {{ m.price | currency:'INR':'symbol':'1.2-2' }}
              </strong>

              <div class="mt-3">
                <span class="badge bg-secondary">
                  Demo product
                </span>
              </div>
            </div>
          </article>

          <mq-medicine-card
            *ngIf="!demoMode"
            [medicine]="m"
          />
        </div>
      </div>
    </section>
  `
})
export class HomeComponent implements OnInit {
  private readonly catalog = inject(CatalogService);
  readonly auth = inject(AuthService);

  categories: Category[] = [];
  featured: Medicine[] = [];

  loading = true;
  error: string | null = null;
  demoMode = false;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.demoMode = false;

    this.catalog.categories().subscribe({
      next: (c) => {
        this.categories = c;
      },
      error: () => {
        this.categories = DEMO_CATEGORIES;
        this.demoMode = true;
      }
    });

    this.catalog.search({ pageSize: 4, sort: 'stock' }).subscribe({
      next: (r) => {
        this.featured = r.items;
        this.loading = false;
      },
      error: () => {
        this.featured = DEMO_MEDICINES;
        this.categories = DEMO_CATEGORIES;
        this.demoMode = true;
        this.loading = false;
        this.error = null;
      }
    });
  }
}
