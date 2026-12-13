import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { roleGuard } from './guards';

describe('roleGuard', () => {
  const tree = {} as UrlTree;
  let router: jasmine.SpyObj<Router>;

  function run(auth: Partial<AuthService>, ...roles: ('Admin' | 'Pharmacist' | 'Customer')[]) {
    router = jasmine.createSpyObj('Router', ['createUrlTree']);
    router.createUrlTree.and.returnValue(tree);
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: auth }, { provide: Router, useValue: router }] });
    return TestBed.runInInjectionContext(() => roleGuard(...roles)({} as ActivatedRouteSnapshot, { url: '/admin' } as RouterStateSnapshot));
  }

  it('allows a user with the right role', () => {
    expect(run({ isLoggedIn: true, hasRole: () => true }, 'Admin')).toBeTrue();
  });

  it('redirects anonymous visitors to the login page', () => {
    expect(run({ isLoggedIn: false }, 'Admin')).toBe(tree);
    expect(router.createUrlTree).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/admin' } });
  });

  it('redirects users with the wrong role to the home page', () => {
    expect(run({ isLoggedIn: true, hasRole: () => false }, 'Admin')).toBe(tree);
    expect(router.createUrlTree).toHaveBeenCalledWith(['/']);
  });
});
