// src/tests/home_redirect.guard.spec.ts
/**
 * Test suite for HomeRedirectGuard.
 * Verifies redirection logic based on token and user$ observable state.
 */

import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { of, throwError } from 'rxjs';

import { HomeRedirectGuard } from '../app/guards/home_redirect.guard';
import { AuthService } from '../app/services/auth.service';

describe('HomeRedirectGuard', () => {
  let guard: HomeRedirectGuard;
  let authMock: any;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj<Router>('Router', ['parseUrl']);

    authMock = {
      token: null,
      user$: of(null),
    };

    TestBed.configureTestingModule({
      providers: [
        HomeRedirectGuard,
        { provide: Router, useValue: routerSpy },
        { provide: AuthService, useValue: authMock },
      ],
    });

    guard = TestBed.inject(HomeRedirectGuard);
  });

  it('should redirect to /dashboard if token exists', async () => {
    authMock.token = 'abc';
    const urlTree = {} as UrlTree;
    routerSpy.parseUrl.and.returnValue(urlTree);

    const value = await guard.canActivate();

    expect(routerSpy.parseUrl).toHaveBeenCalledWith('/dashboard');
    expect(value).toBe(urlTree);
  });

  it('should redirect to /dashboard if user$ emits a user', async () => {
    authMock.token = null;
    authMock.user$ = of({ id: '1' });
    const urlTree = {} as UrlTree;
    routerSpy.parseUrl.and.returnValue(urlTree);

    const value = await guard.canActivate();

    expect(routerSpy.parseUrl).toHaveBeenCalledWith('/dashboard');
    expect(value).toBe(urlTree);
  });

  it('should allow access when no token and no user$', async () => {
    authMock.token = null;
    authMock.user$ = of(null);

    const value = await guard.canActivate();
    expect(value).toBeTrue();
  });

  it('should allow access if user$ throws error', async () => {
    authMock.token = null;
    authMock.user$ = throwError(() => new Error('fail'));

    const value = await guard.canActivate();
    expect(value).toBeTrue();
  });
});
