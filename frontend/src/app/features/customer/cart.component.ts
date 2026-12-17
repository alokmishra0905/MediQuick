import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/api.services';
import { Cart } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-cart',
  standalone: true,
  imports: [NgIf, NgFor, RouterLink, CurrencyPipe, LoadingComponent, AlertComponent],
  template: `
    <h1 class="h3 mb-3">Shopping cart</h1>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <ng-container *ngIf="cart && !loading">
      <div *ngIf="cart.items.length === 0" class="card p-5 text-center">
        <p class="mb-3">Your cart is empty.</p>
        <div><a routerLink="/medicines" class="btn btn-primary">Browse medicines</a></div>
      </div>
      <div *ngIf="cart.items.length > 0" class="row g-4">
        <div class="col-lg-8">
          <div class="card p-3 table-responsive">
            <table class="table align-middle mb-0">
              <caption class="visually-hidden">Items in your cart</caption>
              <thead><tr><th>Medicine</th><th>Price</th><th style="width:150px">Quantity</th><th>Total</th><th></th></tr></thead>
              <tbody>
                <tr *ngFor="let i of cart.items">
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <img class="mq-thumb" [src]="i.imageUrl || 'assets/medicines/tablet-blue.svg'" alt="" />
                      <div>
                        <a [routerLink]="['/medicines', i.medicineId]" class="fw-semibold text-decoration-none">{{ i.name }}</a>
                        <div *ngIf="i.requiresPrescription" class="badge text-bg-warning">Rx</div>
                        <div *ngIf="i.quantity > i.stockQuantity" class="small text-danger">Only {{ i.stockQuantity }} in stock</div>
                      </div>
                    </div>
                  </td>
                  <td>{{ i.unitPrice | currency:'INR':'symbol':'1.2-2' }}</td>
                  <td>
                    <div class="input-group input-group-sm">
                      <button class="btn btn-outline-secondary" [attr.aria-label]="'Decrease ' + i.name" [disabled]="i.quantity <= 1 || busy" (click)="change(i.medicineId, i.quantity - 1)">-</button>
                      <span class="form-control text-center">{{ i.quantity }}</span>
                      <button class="btn btn-outline-secondary" [attr.aria-label]="'Increase ' + i.name" [disabled]="i.quantity >= i.stockQuantity || i.quantity >= 50 || busy" (click)="change(i.medicineId, i.quantity + 1)">+</button>
                    </div>
                  </td>
                  <td class="fw-semibold">{{ i.lineTotal | currency:'INR':'symbol':'1.2-2' }}</td>
                  <td><button class="btn btn-sm btn-outline-danger" [disabled]="busy" (click)="remove(i.medicineId)">Remove</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="card p-3">
            <h2 class="h5">Order summary</h2>
            <div class="d-flex justify-content-between"><span>Items</span><span>{{ cart.itemCount }}</span></div>
            <div class="d-flex justify-content-between fw-bold fs-5 my-2"><span>Subtotal</span><span>{{ cart.subTotal | currency:'INR':'symbol':'1.2-2' }}</span></div>
            <p *ngIf="cart.requiresPrescription" class="alert alert-warning small">Your cart has prescription medicines. You will need an approved prescription at checkout.</p>
            <a routerLink="/checkout" class="btn btn-primary w-100" [class.disabled]="hasStockProblem">Proceed to checkout</a>
            <p *ngIf="hasStockProblem" class="small text-danger mt-2 mb-0">Reduce the quantity of items that exceed the stock.</p>
          </div>
        </div>
      </div>
    </ng-container>`
})
export class CartComponent implements OnInit {
  private readonly service = inject(CartService);
  private readonly toast = inject(ToastService);

  cart: Cart | null = null;
  loading = true;
  busy = false;
  error: string | null = null;

  get hasStockProblem(): boolean { return !!this.cart?.items.some((i) => i.quantity > i.stockQuantity); }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.get().subscribe({
      next: (c) => { this.cart = c; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  change(medicineId: number, quantity: number): void { this.run(this.service.update(medicineId, quantity)); }
  remove(medicineId: number): void { this.run(this.service.remove(medicineId)); }

  private run(request: ReturnType<CartService['get']>): void {
    this.busy = true;
    request.subscribe({
      next: (c) => { this.cart = c; this.busy = false; },
      error: (e) => { this.toast.error(getErrorMessage(e)); this.busy = false; }
    });
  }
}
