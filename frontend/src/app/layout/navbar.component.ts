import { AsyncPipe, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/api.services';

@Component({
  selector: 'mq-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, AsyncPipe, NgIf],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark mq-navbar" aria-label="Main navigation">
      <div class="container">
        <a class="navbar-brand fw-bold" routerLink="/">&#10010; MediQuick</a>
        <button class="navbar-toggler" type="button" (click)="open = !open" [attr.aria-expanded]="open" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" [class.show]="open" (click)="open = false">
          <ul class="navbar-nav me-auto">
            <ng-container *ngIf="(auth.user$ | async) as user; else guestLinks">
              <ng-container *ngIf="user.role === 'Customer'">
                <li class="nav-item"><a class="nav-link" routerLink="/medicines" routerLinkActive="active">Medicines</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/prescriptions" routerLinkActive="active">Prescriptions</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/orders" routerLinkActive="active">My orders</a></li>
              </ng-container>
              <ng-container *ngIf="user.role === 'Admin'">
                <li class="nav-item"><a class="nav-link" routerLink="/admin" [routerLinkActiveOptions]="{exact:true}" routerLinkActive="active">Dashboard</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/medicines" routerLinkActive="active">Medicines</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/categories" routerLinkActive="active">Categories</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/inventory" routerLinkActive="active">Inventory</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/orders" routerLinkActive="active">Orders</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/prescriptions" routerLinkActive="active">Prescriptions</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/customers" routerLinkActive="active">Customers</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/coupons" routerLinkActive="active">Coupons</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/admin/reports" routerLinkActive="active">Reports</a></li>
              </ng-container>
              <ng-container *ngIf="user.role === 'Pharmacist'">
                <li class="nav-item"><a class="nav-link" routerLink="/pharmacist" [routerLinkActiveOptions]="{exact:true}" routerLinkActive="active">Dashboard</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/pharmacist/prescriptions" routerLinkActive="active">Prescription queue</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/pharmacist/orders" routerLinkActive="active">Order processing</a></li>
                <li class="nav-item"><a class="nav-link" routerLink="/pharmacist/inventory" routerLinkActive="active">Availability</a></li>
              </ng-container>
            </ng-container>
            <ng-template #guestLinks>
              <li class="nav-item"><a class="nav-link" routerLink="/medicines" routerLinkActive="active">Medicines</a></li>
            </ng-template>
          </ul>
          <ul class="navbar-nav align-items-lg-center">
            <ng-container *ngIf="(auth.user$ | async) as user; else authLinks">
              <li class="nav-item" *ngIf="user.role === 'Customer'">
                <a class="nav-link" routerLink="/cart" routerLinkActive="active">Cart
                  <span class="badge rounded-pill text-bg-light" *ngIf="(cart.count$ | async) as count">{{ count }}</span></a>
              </li>
              <li class="nav-item"><a class="nav-link" routerLink="/notifications" routerLinkActive="active">Notifications</a></li>
              <li class="nav-item"><a class="nav-link" routerLink="/profile" routerLinkActive="active">{{ user.fullName }}</a></li>
              <li class="nav-item"><button type="button" class="btn btn-sm btn-outline-light ms-lg-2" (click)="auth.logout()">Log out</button></li>
            </ng-container>
            <ng-template #authLinks>
              <li class="nav-item"><a class="nav-link" routerLink="/login" routerLinkActive="active">Log in</a></li>
              <li class="nav-item"><a class="btn btn-sm btn-light ms-lg-2" routerLink="/register">Register</a></li>
            </ng-template>
          </ul>
        </div>
      </div>
    </nav>`
})
export class NavbarComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  open = false;

  ngOnInit(): void {
    // Load the cart count once for logged-in customers so the badge is correct after a page refresh.
    if (this.auth.hasRole('Customer')) this.cart.get().subscribe({ error: () => undefined });
  }
}
