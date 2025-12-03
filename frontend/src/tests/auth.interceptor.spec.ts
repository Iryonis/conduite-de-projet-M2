// src/tests/auth.interceptor.spec.ts
/**
 * Documentation: Unit tests for the authInterceptor.
 * Ensures correct header handling and authentication error behavior.
 */

import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  provideHttpClientTesting,
  HttpTestingController,
} from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';

import { authInterceptor } from '../app/interceptors/auth.interceptor';
import { AuthService } from '../app/services/auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let routerSpy: jasmine.SpyObj<Router>;
  let authMock: {
    token$: any;
    logout: jasmine.Spy;
  };

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    authMock = {
      token$: of(null),
      logout: jasmine.createSpy('logout'),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: AuthService, useValue: authMock },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should NOT add Authorization header for public routes', () => {
    authMock.token$ = of('FAKE_TOKEN');

    http.get('/users/login').subscribe();

    const req = httpMock.expectOne('/users/login');
    expect(req.request.headers.has('Authorization')).toBeFalse(); // public route
    req.flush({});
  });

  it('should add Authorization header for private routes', () => {
    authMock.token$ = of('FAKE_TOKEN');

    http.get('/api/projects').subscribe();

    const req = httpMock.expectOne('/api/projects');
    expect(req.request.headers.get('Authorization')).toBe('FAKE_TOKEN');
    req.flush({});
  });

  it('should NOT add Authorization header when no token', () => {
    authMock.token$ = of(null);

    http.get('/api/projects').subscribe();

    const req = httpMock.expectOne('/api/projects');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('should call logout + redirect on 401 for private routes', (done) => {
    authMock.token$ = of('TOKEN');

    http.get('/api/projects').subscribe({
      next: () => fail('Should error'),
      error: (err: HttpErrorResponse) => {
        expect(authMock.logout).toHaveBeenCalled();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
        expect(err.status).toBe(401);
        done();
      },
    });

    const req = httpMock.expectOne('/api/projects');
    expect(req.request.headers.get('Authorization')).toBe('TOKEN');
    req.flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' },
    );
  });

  it('should NOT logout on non-401 errors', (done) => {
    authMock.token$ = of('TOKEN');

    http.get('/api/projects').subscribe({
      next: () => fail('Should error'),
      error: (err: HttpErrorResponse) => {
        expect(authMock.logout).not.toHaveBeenCalled();
        expect(routerSpy.navigate).not.toHaveBeenCalled();
        expect(err.status).toBe(500);
        done();
      },
    });

    const req = httpMock.expectOne('/api/projects');
    expect(req.request.headers.get('Authorization')).toBe('TOKEN');
    req.flush(
      { message: 'Server error' },
      { status: 500, statusText: 'Server Error' },
    );
  });
});
