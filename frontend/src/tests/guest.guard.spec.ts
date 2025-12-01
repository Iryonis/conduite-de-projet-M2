// src/tests/guest.guard.spec.ts
/**
 * Test suite for guestGuard.
 * Verifies access rules for guest (unauthenticated) users versus authenticated users.
 */

import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { guestGuard } from '../app/guards/guest.guard';
import { AuthService } from '../app/services/auth.service';

describe('guestGuard', () => {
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

  it('should allow access for guests (not authenticated)', () => {
    authServiceMock.token = null;
    authServiceMock.currentUser = null;

    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as any, {} as any),
    );

    expect(result).toBeTrue();
    expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();
  });

  it('should block access and redirect to /dashboard for authenticated users', () => {
    authServiceMock.token = '123';
    authServiceMock.currentUser = { id: '1' };

    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as any, {} as any),
    );

    expect(result).toBeFalse();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });
});
