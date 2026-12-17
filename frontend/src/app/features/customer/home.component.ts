
import { NgFor, NgIf } from '@angular/common';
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

@Component({
  selector: 'mq-home',
  standalone: true,
  imports: [
    RouterLink,
    NgFor,
    NgIf,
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

          <a *ngIf="!auth.isLoggedIn"
             routerLink="/register"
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

    <section class="mb-5" aria-labelledby="cat-title">
      <h2 id="cat-title" class="h4 mb-3">Shop by category</h2>

      <div *ngIf="categories.length === 0 && !loading"
           class="text-muted small mb-3">
        No categories are currently available.
      </div>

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

      <div *ngIf="!loading && !error && featured.length === 0"
           class="card p-4 text-center text-muted">
        No medicines are currently available.
      </div>

      <div class="row g-3">
        <div class="col-sm-6 col-lg-3"
             *ngFor="let m of featured">
          <mq-medicine-card [medicine]="m" />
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

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.categories = [];
    this.featured = [];

    this.catalog.categories().subscribe({
      next: (c) => {
        this.categories = c;
      },
      error: () => {
        this.categories = [];
      }
    });

    this.catalog.search({ pageSize: 4, sort: 'stock' }).subscribe({
      next: (r) => {
        this.featured = r.items;
        this.loading = false;
      },
      error: () => {
        this.featured = [];
        this.loading = false;
        this.error = 'Unable to load medicines. Please check the server connection and try again.';
      }
    });
  }
}
