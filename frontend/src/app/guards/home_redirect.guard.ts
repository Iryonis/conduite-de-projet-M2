import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
/**
 * Guard to redirect authenticated users away from the home page.
 */
export class HomeRedirectGuard implements CanActivate {
  constructor(
    private _auth: AuthService,
    private _router: Router,
  ) {}

  /**
   * Determines whether the route can be activated.
   * @returns A promise that resolves to true if the route can be activated, or a UrlTree to redirect to
   */
  async canActivate(): Promise<boolean | UrlTree> {
    const hasToken = !!(this._auth as any).token;
    if (hasToken) return this._router.parseUrl('/dashboard');

    try {
      const user = await firstValueFrom((this._auth as any).user$);
      if (user) return this._router.parseUrl('/dashboard');
    } catch {
      // ignore and allow access to the public page
    }

    return true;
  }
}
