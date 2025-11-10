import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class HomeRedirectGuard implements CanActivate {
  constructor(
    private auth: AuthService,
    private router: Router,
  ) {}

  async canActivate(): Promise<boolean | UrlTree> {
    // vérifie d'abord un token synchrone si disponible, sinon attend la valeur user$
    const hasToken = !!(this.auth as any).token;
    if (hasToken) return this.router.parseUrl('/dashboard');

    // si aucun token synchron, lire user$ (si AuthService expose user$ observable)
    try {
      const user = await firstValueFrom((this.auth as any).user$);
      if (user) return this.router.parseUrl('/dashboard');
    } catch {
      // ignore et laisser accéder à la page publique
    }

    return true;
  }
}
