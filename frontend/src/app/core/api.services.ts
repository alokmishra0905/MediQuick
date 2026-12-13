import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AdminDashboard, AppNotification, Cart, Category, Coupon, CouponValidation, Medicine, MedicineForm, MedicineQuery,
  Order, OrderStatus, PagedResult, PharmacistDashboard, PlaceOrderRequest, Prescription, PrescriptionStatus,
  ReorderResult, SalesPoint, User
} from './models';

const api = environment.apiUrl;

/** Medicines + categories (public catalogue and admin CRUD). */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  search(query: MedicineQuery): Observable<PagedResult<Medicine>> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    });
    return this.http.get<PagedResult<Medicine>>(`${api}/medicines`, { params });
  }
  get(id: number): Observable<Medicine> { return this.http.get<Medicine>(`${api}/medicines/${id}`); }
  create(m: MedicineForm): Observable<Medicine> { return this.http.post<Medicine>(`${api}/medicines`, m); }
  update(id: number, m: MedicineForm): Observable<Medicine> { return this.http.put<Medicine>(`${api}/medicines/${id}`, m); }
  remove(id: number): Observable<void> { return this.http.delete<void>(`${api}/medicines/${id}`); }
  updateStock(id: number, quantity: number): Observable<Medicine> { return this.http.patch<Medicine>(`${api}/medicines/${id}/stock`, { quantity }); }
  setAvailability(id: number, isActive: boolean): Observable<Medicine> {
    return this.http.patch<Medicine>(`${api}/medicines/${id}/availability`, null, { params: { isActive } });
  }

  categories(): Observable<Category[]> { return this.http.get<Category[]>(`${api}/categories`); }
  createCategory(c: { name: string; description?: string }): Observable<Category> { return this.http.post<Category>(`${api}/categories`, c); }
  updateCategory(id: number, c: { name: string; description?: string }): Observable<Category> { return this.http.put<Category>(`${api}/categories/${id}`, c); }
  deleteCategory(id: number): Observable<void> { return this.http.delete<void>(`${api}/categories/${id}`); }
}

/** Shopping cart. Keeps an item counter stream for the navbar badge. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly countSubject = new BehaviorSubject<number>(0);
  readonly count$ = this.countSubject.asObservable();

  get(): Observable<Cart> { return this.http.get<Cart>(`${api}/cart`).pipe(tap((c) => this.countSubject.next(c.itemCount))); }
  add(medicineId: number, quantity = 1): Observable<Cart> {
    return this.http.post<Cart>(`${api}/cart`, { medicineId, quantity }).pipe(tap((c) => this.countSubject.next(c.itemCount)));
  }
  update(medicineId: number, quantity: number): Observable<Cart> {
    return this.http.put<Cart>(`${api}/cart/${medicineId}`, { quantity }).pipe(tap((c) => this.countSubject.next(c.itemCount)));
  }
  remove(medicineId: number): Observable<Cart> {
    return this.http.delete<Cart>(`${api}/cart/${medicineId}`).pipe(tap((c) => this.countSubject.next(c.itemCount)));
  }
  reset(): void { this.countSubject.next(0); }
  validateCoupon(code: string, subTotal: number): Observable<CouponValidation> {
    return this.http.post<CouponValidation>(`${api}/coupons/validate`, { code, subTotal });
  }
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  place(request: PlaceOrderRequest): Observable<Order> { return this.http.post<Order>(`${api}/orders`, request); }
  mine(): Observable<Order[]> { return this.http.get<Order[]>(`${api}/orders/mine`); }
  all(status?: OrderStatus | '', prescriptionOnly = false): Observable<Order[]> {
    let params = new HttpParams().set('prescriptionOnly', prescriptionOnly);
    if (status) params = params.set('status', status);
    return this.http.get<Order[]>(`${api}/orders`, { params });
  }
  get(id: number): Observable<Order> { return this.http.get<Order>(`${api}/orders/${id}`); }
  cancel(id: number): Observable<Order> { return this.http.post<Order>(`${api}/orders/${id}/cancel`, {}); }
  reorder(id: number): Observable<ReorderResult> { return this.http.post<ReorderResult>(`${api}/orders/${id}/reorder`, {}); }
  updateStatus(id: number, status: OrderStatus): Observable<Order> { return this.http.put<Order>(`${api}/orders/${id}/status`, { status }); }
}

@Injectable({ providedIn: 'root' })
export class PrescriptionService {
  private readonly http = inject(HttpClient);

  upload(patientName: string, doctorName: string, file: File): Observable<Prescription> {
    const form = new FormData();
    form.append('patientName', patientName);
    form.append('doctorName', doctorName);
    form.append('file', file);
    return this.http.post<Prescription>(`${api}/prescriptions`, form);
  }
  mine(): Observable<Prescription[]> { return this.http.get<Prescription[]>(`${api}/prescriptions/mine`); }
  all(status?: PrescriptionStatus | ''): Observable<Prescription[]> {
    return this.http.get<Prescription[]>(`${api}/prescriptions`, { params: status ? { status } : {} });
  }
  get(id: number): Observable<Prescription> { return this.http.get<Prescription>(`${api}/prescriptions/${id}`); }
  /** Files are protected, so they are downloaded with the JWT as a blob (an <img src> cannot send headers). */
  file(id: number): Observable<Blob> { return this.http.get(`${api}/prescriptions/${id}/file`, { responseType: 'blob' }); }
  review(id: number, approve: boolean, note: string): Observable<Prescription> {
    return this.http.put<Prescription>(`${api}/prescriptions/${id}/review`, { approve, note });
  }
}

/** Users, coupons, dashboards, reports and notifications. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  customers(search = ''): Observable<User[]> { return this.http.get<User[]>(`${api}/users/customers`, { params: search ? { search } : {} }); }
  setCustomerActive(id: number, isActive: boolean): Observable<User> { return this.http.patch<User>(`${api}/users/${id}/active`, null, { params: { isActive } }); }
  profile(): Observable<User> { return this.http.get<User>(`${api}/users/me`); }
  updateProfile(p: { fullName: string; phone?: string | null; address?: string | null }): Observable<User> { return this.http.put<User>(`${api}/users/me`, p); }

  coupons(): Observable<Coupon[]> { return this.http.get<Coupon[]>(`${api}/coupons`); }
  saveCoupon(c: Partial<Coupon>, id?: number): Observable<Coupon> {
    return id ? this.http.put<Coupon>(`${api}/coupons/${id}`, c) : this.http.post<Coupon>(`${api}/coupons`, c);
  }
  deleteCoupon(id: number): Observable<void> { return this.http.delete<void>(`${api}/coupons/${id}`); }

  adminDashboard(): Observable<AdminDashboard> { return this.http.get<AdminDashboard>(`${api}/dashboard/admin`); }
  pharmacistDashboard(): Observable<PharmacistDashboard> { return this.http.get<PharmacistDashboard>(`${api}/dashboard/pharmacist`); }
  salesReport(from: string, to: string): Observable<SalesPoint[]> { return this.http.get<SalesPoint[]>(`${api}/dashboard/sales-report`, { params: { from, to } }); }
  lowStock(): Observable<Medicine[]> { return this.http.get<Medicine[]>(`${api}/medicines/low-stock`); }

  notifications(): Observable<AppNotification[]> { return this.http.get<AppNotification[]>(`${api}/notifications`); }
  markNotificationsRead(): Observable<void> { return this.http.post<void>(`${api}/notifications/read-all`, {}); }
}
