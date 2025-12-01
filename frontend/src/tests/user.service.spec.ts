/**
 * File Path: src/tests/user.service.spec.ts
 * This file contains unit tests for the UserService.
 * It validates user retrieval, state management (users$ and loading$),
 * error handling, and store reset behavior.
 */

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { UserService } from '../app/services/user.service';
import { User } from '../app/services/auth.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  /**
   * Runs before each test.
   * Initializes the testing module and injects dependencies.
   */
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [UserService],
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  /**
   * Runs after each test.
   * Ensures that there are no pending HTTP requests.
   */
  afterEach(() => {
    httpMock.verify();
  });

  /**
   * ================================
   * GET ALL USERS
   * ================================
   */
  it('getAllUsers should call /api/users, update users$ and loading$', async () => {
    const mockUsers: User[] = [
      { id: '1', name: 'Alice', email: 'alice@test.com' },
      { id: '2', name: 'Bob', email: 'bob@test.com' },
    ];

    // Track last emitted loading state
    let lastLoading: boolean | undefined;
    service.getLoading().subscribe((v) => (lastLoading = v));

    const promise = service.getAllUsers();

    // Loading should be set to true immediately
    expect(lastLoading).toBeTrue();

    const req = httpMock.expectOne('/api/users');
    expect(req.request.method).toBe('GET');

    // Simulate backend success response
    req.flush({ success: true, data: mockUsers });

    const users = await promise;
    expect(users).toEqual(mockUsers);

    // Verify that users$ observable is updated
    let currentUsers: User[] | undefined;
    const sub = service.getUsers().subscribe((u) => (currentUsers = u));
    sub.unsubscribe();

    expect(currentUsers).toEqual(mockUsers);

    // Loading should be reset to false in finally block
    expect(lastLoading).toBeFalse();
  });

  /**
   * Handles backend errors when retrieving all users.
   */
  it('getAllUsers should map backend error message', async () => {
    let lastLoading: boolean | undefined;
    service.getLoading().subscribe((v) => (lastLoading = v));

    const promise = service.getAllUsers();

    const req = httpMock.expectOne('/api/users');
    req.flush(
      { message: 'Something went wrong' },
      { status: 500, statusText: 'Server Error' },
    );

    await expectAsync(promise).toBeRejectedWithError('Something went wrong');

    // Loading must be reset even on error
    expect(lastLoading).toBeFalse();
  });

  /**
   * ================================
   * GET USER BY ID
   * ================================
   */
  it('getUserById should return a user on success', async () => {
    const mockUser: User = { id: '1', name: 'Alice', email: 'alice@test.com' };

    const promise = service.getUserById('1');

    const req = httpMock.expectOne('/api/users/1');
    expect(req.request.method).toBe('GET');

    req.flush({ success: true, data: mockUser });

    await expectAsync(promise).toBeResolvedTo(mockUser);
  });

  /**
   * Handles backend errors when retrieving a user by ID.
   */
  it('getUserById should map errors from backend', async () => {
    const promise = service.getUserById('42');

    const req = httpMock.expectOne('/api/users/42');
    req.flush(
      { message: 'Utilisateur non trouvé.' },
      { status: 404, statusText: 'Not Found' },
    );

    await expectAsync(promise).toBeRejectedWithError('Utilisateur non trouvé.');
  });

  /**
   * ================================
   * CLEAR USERS STORE
   * ================================
   */
  it('clearUsers should reset users$ to empty array', (done) => {
    // Simulate a non-empty initial state
    (service as any).users$.next([
      { id: '1', name: 'Alice', email: 'alice@test.com' } as User,
    ]);

    const sub = service.getUsers().subscribe((users) => {
      if (users.length === 0) {
        expect(users).toEqual([]);
        sub.unsubscribe();
        done();
      }
    });

    // Clear users store
    service.clearUsers();
  });
});
