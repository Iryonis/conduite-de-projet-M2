import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;

  if (
    req.url.includes('/api/users/login') ||
    req.url.includes('/api/users/register')
  ) {
    return next(req);
  }

  if (token) {
    req = req.clone({
      setHeaders: { Authorization: token },
    });
  }

  return next(req);
};
