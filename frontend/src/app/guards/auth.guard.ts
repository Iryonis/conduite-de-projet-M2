import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 *  Guard to restrict access to routes for authenticated users.
 * @returns boolean
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const isAuthenticated = !!auth.token && !!auth.currentUser;
  if (isAuthenticated) return true;

  router.navigateByUrl('/login');
  return false;
};
