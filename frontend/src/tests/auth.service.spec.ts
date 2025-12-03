// src/tests/auth.service.spec.ts
/**
 * Documentation: Unit tests for the AuthService.
 * Covers login success/error handling and logout behavior.
 */

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService, User } from '../app/services/auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('login should call /api/users/login and store user + token', async () => {
    const email = 'john@example.com';
    const password = 'secret';

    const loginPromise = service.login(email, password);

    const req = httpMock.expectOne('/api/users/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email, password });

    const mockUser: User = { id: '1', name: 'John Doe', email };
    req.flush({
      success: true,
      data: {
        user: mockUser,
        token: 'TOKEN_123',
      },
    });

    const user = await loginPromise;

    // returned value
    expect(user).toEqual(mockUser);

    // getters
    expect(service.currentUser).toEqual(mockUser);
    expect(service.token).toBe('TOKEN_123');

    // localStorage
    expect(localStorage.getItem('user')).toBe(JSON.stringify(mockUser));
    expect(localStorage.getItem('token')).toBe('TOKEN_123');
  });

  it('login should throw mapped error message when backend returns error', async () => {
    const email = 'john@example.com';
    const password = 'wrong';

    const promise = service.login(email, password);

    const req = httpMock.expectOne('/api/users/login');
    expect(req.request.method).toBe('POST');

    req.flush(
      { message: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await expectAsync(promise).toBeRejectedWithError('Invalid credentials');
  });

  it('logout should clear session and localStorage', () => {
    const mockUser: User = { id: '1', name: 'John Doe', email: 'john@example.com' };

    // we use the private method via "any" to prepare a session
    (service as any).setSession(mockUser, 'TOKEN_123');

    expect(service.currentUser).toEqual(mockUser);
    expect(service.token).toBe('TOKEN_123');

    service.logout();

    expect(service.currentUser).toBeNull();
    expect(service.token).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });
});
