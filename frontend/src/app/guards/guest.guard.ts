import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Si l'utilisateur est déjà connecté, redirige vers dashboard
  if (auth.token && auth.currentUser) {
    router.navigateByUrl('/dashboard');
    return false;
  }

  return true;
};
