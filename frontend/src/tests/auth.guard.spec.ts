// src/tests/auth.guard.spec.ts
/**
 * Documentation: Unit tests for the authGuard function.
 * Verifies access control based on authentication state.
 */

import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { authGuard } from '../app/guards/auth.guard';
import { AuthService } from '../app/services/auth.service';

describe('authGuard', () => {
  let routerSpy: jasmine.SpyObj<Router>;
  let authServiceMock: any;

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl']);

    authServiceMock = {
      token: null,
      currentUser: null,
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: AuthService, useValue: authServiceMock },
      ],
    });
  });

  it('should allow access when authenticated', () => {
    authServiceMock.token = 'abc';
    authServiceMock.currentUser = { id: '1', email: 'test@test.com' };

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any),
    );

    expect(result).toBeTrue();
    expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();
  });

  it('should block access and redirect to /login when not authenticated', () => {
    authServiceMock.token = null;
    authServiceMock.currentUser = null;

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any),
    );

    expect(result).toBeFalse();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
