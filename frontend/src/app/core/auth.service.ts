import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, Role, User } from './models';

const TOKEN_KEY = 'mediquick_token';
const USER_KEY = 'mediquick_user';
const EXPIRES_KEY = 'mediquick_expires';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly userSubject = new BehaviorSubject<User | null>(this.restoreUser());
  /** Components subscribe to this stream (RxJS) to react to login/logout. */
  readonly user$ = this.userSubject.asObservable();
  readonly isLoggedIn$ = this.user$.pipe(map((u) => !!u));

  get user(): User | null { return this.userSubject.value; }
  get token(): string | null { return this.isTokenValid() ? localStorage.getItem(TOKEN_KEY) : null; }
  get isLoggedIn(): boolean { return !!this.user && !!this.token; }

  hasRole(...roles: Role[]): boolean {
    const user = this.user;
    return !!user && roles.includes(user.role);
  }

  register(payload: { fullName: string; email: string; password: string; phone?: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.url}/register`, payload).pipe(tap((r) => this.store(r)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.url}/login`, { email, password }).pipe(tap((r) => this.store(r)));
  }

  logout(redirect = true): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXPIRES_KEY);
    this.userSubject.next(null);
    if (redirect) this.router.navigate(['/login']);
  }

  updateStoredUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.userSubject.next(user);
  }

  /** Where each role lands after logging in. */
  homeRouteFor(role: Role): string {
    return role === 'Admin' ? '/admin' : role === 'Pharmacist' ? '/pharmacist' : '/medicines';
  }

  private store(response: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, response.token);
    localStorage.setItem(EXPIRES_KEY, response.expiresAt);
    this.updateStoredUser(response.user);
  }

  private isTokenValid(): boolean {
    const token = localStorage.getItem(TOKEN_KEY);
    const expires = localStorage.getItem(EXPIRES_KEY);
    if (!token || !expires) return false;
    return new Date(expires).getTime() > Date.now();
  }

  private restoreUser(): User | null {
    try {
      if (!this.isTokenValid()) return null;
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
