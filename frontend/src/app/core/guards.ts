import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

/** Only logged-in users may enter. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Factory guard: only the listed roles may enter, everyone else is redirected home. */
export const roleGuard = (...roles: Role[]): CanActivateFn => (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  return auth.hasRole(...roles) ? true : router.createUrlTree(['/']);
};
