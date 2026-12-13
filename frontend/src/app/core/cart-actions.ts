import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { CartService } from './api.services';
import { Medicine } from './models';
import { ToastService } from './toast.service';
import { getErrorMessage } from './utils';

/** One place that implements "Add to cart" for the home page, catalogue and details page. */
@Injectable({ providedIn: 'root' })
export class CartActions {
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  add(medicine: Pick<Medicine, 'id' | 'name'>, quantity = 1): void {
    if (!this.auth.isLoggedIn) {
      this.toast.info('Please log in to add medicines to your cart.');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    if (!this.auth.hasRole('Customer')) {
      this.toast.error('Only customer accounts can place orders.');
      return;
    }
    this.cart.add(medicine.id, quantity).subscribe({
      next: () => this.toast.success(`${medicine.name} added to your cart.`),
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
