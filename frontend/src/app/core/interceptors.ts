
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

/** Adds JWT to requests sent to the configured backend API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;

  const apiUrl = environment.apiUrl.replace(/\/+$/, '');
  const isApiRequest =
    req.url === apiUrl || req.url.startsWith(`${apiUrl}/`);

  if (token && isApiRequest) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(req);
};

/** Logs out the user when an authenticated API request returns 401. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLoginCall =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/register');

      if (error.status === 401 && !isLoginCall && auth.isLoggedIn) {
        auth.logout();
      }

      return throwError(() => error);
    })
  );
};
