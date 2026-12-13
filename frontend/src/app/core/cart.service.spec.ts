import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CartService } from './api.services';
import { Cart } from './models';

describe('CartService', () => {
  let service: CartService;
  let http: HttpTestingController;
  const cart: Cart = { items: [], subTotal: 0, itemCount: 3, requiresPrescription: false };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(CartService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('publishes the item count after adding to the cart', () => {
    let count = -1;
    service.count$.subscribe((c) => (count = c));
    service.add(7, 2).subscribe();
    const req = http.expectOne('/api/cart');
    expect(req.request.body).toEqual({ medicineId: 7, quantity: 2 });
    req.flush(cart);
    expect(count).toBe(3);
  });

  it('resets the counter', () => {
    let count = -1;
    service.count$.subscribe((c) => (count = c));
    service.reset();
    expect(count).toBe(0);
  });
});
