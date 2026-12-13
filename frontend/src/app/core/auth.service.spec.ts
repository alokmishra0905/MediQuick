import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { AuthResponse } from './models';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const response: AuthResponse = {
    token: 'jwt-token',
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    user: { id: 1, fullName: 'Test', email: 't@t.com', role: 'Customer', loyaltyPoints: 0, isActive: true, createdAt: new Date().toISOString() }
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule], providers: [{ provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } }] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('stores the token and user after login', () => {
    service.login('t@t.com', 'Secret123').subscribe();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 't@t.com', password: 'Secret123' });
    req.flush(response);

    expect(service.isLoggedIn).toBeTrue();
    expect(service.token).toBe('jwt-token');
    expect(service.hasRole('Customer')).toBeTrue();
    expect(service.hasRole('Admin')).toBeFalse();
  });

  it('clears the session on logout', () => {
    service.login('t@t.com', 'Secret123').subscribe();
    http.expectOne('/api/auth/login').flush(response);
    service.logout(false);
    expect(service.isLoggedIn).toBeFalse();
    expect(localStorage.getItem('mediquick_token')).toBeNull();
  });

  it('treats an expired token as logged out', () => {
    localStorage.setItem('mediquick_token', 'old');
    localStorage.setItem('mediquick_expires', new Date(Date.now() - 1000).toISOString());
    expect(service.token).toBeNull();
  });

  it('maps roles to their home route', () => {
    expect(service.homeRouteFor('Admin')).toBe('/admin');
    expect(service.homeRouteFor('Pharmacist')).toBe('/pharmacist');
    expect(service.homeRouteFor('Customer')).toBe('/medicines');
  });
});
