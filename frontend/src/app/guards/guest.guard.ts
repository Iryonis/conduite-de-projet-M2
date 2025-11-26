import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Guard to restrict access to routes for authenticated users.
 * @returns boolean
 */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.token && auth.currentUser) {
    router.navigateByUrl('/dashboard');
    return false;
  }

  return true;
};
