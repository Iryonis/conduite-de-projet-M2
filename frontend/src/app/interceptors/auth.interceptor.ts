import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { catchError, throwError, switchMap, take } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const isPublicRoute = req.url.includes('/users/login') || req.url.includes('/users/register');

  return auth.token$.pipe(
    take(1),
    switchMap((token) => {
      let finalReq = req;
      if (token && !isPublicRoute) {
        finalReq = req.clone({
          setHeaders: {
            Authorization: token,
          },
        });
      }

      return next(finalReq);
    }),
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !isPublicRoute) {
        auth.logout();
        router.navigate(['/login']);
      }
      return throwError(() => err);
    }),
  );
};
