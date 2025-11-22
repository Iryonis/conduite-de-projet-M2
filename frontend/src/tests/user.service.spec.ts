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

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [UserService],
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('getAllUsers should call /api/users, update users$ and loading$', async () => {
    const mockUsers: User[] = [
      { id: '1', name: 'Alice', email: 'alice@test.com' },
      { id: '2', name: 'Bob', email: 'bob@test.com' },
    ];

    let lastLoading: boolean | undefined;
    service.getLoading().subscribe((v) => (lastLoading = v));

    const promise = service.getAllUsers();

    expect(lastLoading).toBeTrue(); // loading passé à true

    const req = httpMock.expectOne('/api/users');
    expect(req.request.method).toBe('GET');

    req.flush({ success: true, data: mockUsers });

    const users = await promise;
    expect(users).toEqual(mockUsers);

    let currentUsers: User[] | undefined;
    const sub = service.getUsers().subscribe((u) => (currentUsers = u));
    sub.unsubscribe();

    expect(currentUsers).toEqual(mockUsers);
    expect(lastLoading).toBeFalse(); // remis à false dans finally
  });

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
    expect(lastLoading).toBeFalse();
  });

  it('getUserById should return a user on success', async () => {
    const mockUser: User = { id: '1', name: 'Alice', email: 'alice@test.com' };

    const promise = service.getUserById('1');

    const req = httpMock.expectOne('/api/users/1');
    expect(req.request.method).toBe('GET');

    req.flush({ success: true, data: mockUser });

    await expectAsync(promise).toBeResolvedTo(mockUser);
  });

  it('getUserById should map errors from backend', async () => {
    const promise = service.getUserById('42');

    const req = httpMock.expectOne('/api/users/42');
    req.flush(
      { message: 'Utilisateur non trouvé.' },
      { status: 404, statusText: 'Not Found' },
    );

    await expectAsync(promise).toBeRejectedWithError('Utilisateur non trouvé.');
  });

  it('clearUsers should reset users$ to empty array', (done) => {
    // on simule un état non vide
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

    service.clearUsers();
  });
});
