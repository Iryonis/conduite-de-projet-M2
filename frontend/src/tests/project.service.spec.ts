// src/tests/project.service.spec.ts
/**
 * Test suite for ProjectService.
 * Verifies fetching, retrieval, deletion, and clearing of projects with BehaviorSubject updates.
 */

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { ProjectService, Project } from '../app/services/project.service';
import { UserService } from '../app/services/user.service';
import { skip, take } from 'rxjs/operators';

describe('ProjectService', () => {
  let service: ProjectService;
  let httpMock: HttpTestingController;
  let userServiceStub: jasmine.SpyObj<UserService>;

  beforeEach(() => {
    userServiceStub = jasmine.createSpyObj<UserService>('UserService', ['getAllUsers']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        ProjectService,
        { provide: UserService, useValue: userServiceStub },
      ],
    });

    service = TestBed.inject(ProjectService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetchUserProjects should call /api/projects, update projects$ and loading$', async () => {
    const mockProjects: Project[] = [
      { id: '1', name: 'Project A' },
      { id: '2', name: 'Project B' },
    ];

    let lastLoading: boolean | undefined;
    service.getLoading().subscribe((v) => (lastLoading = v));

    const promise = service.fetchUserProjects();

    expect(lastLoading).toBeTrue();

    const req = httpMock.expectOne('/api/projects');
    expect(req.request.method).toBe('GET');

    req.flush({ success: true, data: mockProjects });

    const projects = await promise;
    expect(projects).toEqual(mockProjects);

    let current: Project[] | undefined;
    const sub = service.getProjects().subscribe((p) => (current = p));
    sub.unsubscribe();

    expect(current).toEqual(mockProjects);
    expect(lastLoading).toBeFalse();
  });

  it('getProjectById should return project on success', async () => {
    const mockProject: Project = { id: '1', name: 'Project A' };

    const promise = service.getProjectById('1');

    const req = httpMock.expectOne('/api/projects/1');
    expect(req.request.method).toBe('GET');

    req.flush({ success: true, data: mockProject });

    await expectAsync(promise).toBeResolvedTo(mockProject);
  });

  it('getProjectById should map backend error', async () => {
    const promise = service.getProjectById('42');

    const req = httpMock.expectOne('/api/projects/42');
    req.flush(
      { message: 'Projet non trouvé' },
      { status: 404, statusText: 'Not Found' },
    );

    await expectAsync(promise).toBeRejectedWithError('Projet non trouvé');
  });

  it('deleteProject should call DELETE and remove project from BehaviorSubject', async () => {
    const initial: Project[] = [
      { id: '1', name: 'Project A' },
      { id: '2', name: 'Project B' },
    ];

    // fill the internal BehaviorSubject
    (service as any).projects$.next(initial);

    const promise = service.deleteProject('1');

    const req = httpMock.expectOne('/api/projects/1');
    expect(req.request.method).toBe('DELETE');
    req.flush({});

    await promise;

    let current: Project[] | undefined;
    const sub = service.getProjects().subscribe((p) => (current = p));
    sub.unsubscribe();

    expect(current).toEqual([{ id: '2', name: 'Project B' } as Project]);
  });

  it('clearProjects should reset projects$ to []', (done) => {
    // set an initial value in the BehaviorSubject
    (service as any).projects$.next([{ id: '1', name: 'Project A' } as Project]);

    // listen ONLY to the next emission, after clearProjects()
    service
      .getProjects()
      .pipe(skip(1), take(1))
      .subscribe((projects) => {
        expect(projects).toEqual([]);
        done();
      });

    service.clearProjects();
  });
});
