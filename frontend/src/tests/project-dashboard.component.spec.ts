// src/tests/project-dashboard.component.spec.ts
/**
 * Test suite for ProjectDashboardComponent.
 * Verifies initialization, project loading, navigation, and error handling.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { ProjectDashboardComponent } from '../app/pages/project_dashboard/project_dashboard.component';
import { AuthService } from '../app/services/auth.service';
import { ProjectService, Project } from '../app/services/project.service';
import { TestService } from '../app/services/test.service';
import { ReleaseService } from '../app/services/release.service';

describe('ProjectDashboardComponent', () => {
  let fixture: ComponentFixture<ProjectDashboardComponent>;
  let component: ProjectDashboardComponent;
  let router: Router;
  let routeMock: any;
  let authMock: any;
  let projectServiceMock: any;
  let testServiceMock: any;
  let releaseServiceMock: any;

  beforeEach(async () => {
    routeMock = {
      snapshot: {
        paramMap: {
          get: jasmine.createSpy().and.returnValue('123'),
        },
      },
    };

    authMock = {
      currentUser: { _id: 'u1' },
    };

    projectServiceMock = {
      getProjectById: jasmine
        .createSpy('getProjectById')
        .and.returnValue(
          Promise.resolve({ _id: '123', name: 'Test project', owner: { _id: 'u1' } } as any),
        ),
      deleteProject: jasmine.createSpy('deleteProject'),
      removeMember: jasmine.createSpy('removeMember'),
    };

    testServiceMock = {
      updateTestStatus: jasmine.createSpy('updateTestStatus').and.returnValue(Promise.resolve()),
    };

    releaseServiceMock = {
      getLatestRelease: jasmine.createSpy('getLatestRelease').and.returnValue(Promise.resolve(null)),
    };

    await TestBed.configureTestingModule({
      // IMPORTANT: HttpClientTestingModule MUST be imported BEFORE the component
      // This ensures HttpClient is properly mocked for all services
      imports: [HttpClientTestingModule, RouterTestingModule, ProjectDashboardComponent],
      providers: [
        { provide: ActivatedRoute, useValue: routeMock },
        { provide: AuthService, useValue: authMock },
        { provide: ProjectService, useValue: projectServiceMock },
        { provide: TestService, useValue: testServiceMock },
        { provide: ReleaseService, useValue: releaseServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    fixture = TestBed.createComponent(ProjectDashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should set error when project id is missing', async () => {
    (routeMock.snapshot.paramMap.get as jasmine.Spy).and.returnValue(null);

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.error()).toBe('ID de projet manquant');
    expect(component.loading()).toBeFalse();
  });

  it('should load project on init when id is present', async () => {
    const mockProject: Project = {
      id: '123',
      name: 'Demo',
      stats: {
        tasksCount: 0,
        closedTasksCount: 0,
        issuesCount: 0,
        closedIssuesCount: 0,
      },
    } as any;
    projectServiceMock.getProjectById.and.returnValue(
      Promise.resolve(mockProject),
    );

    fixture.detectChanges();
    await fixture.whenStable();

    expect(projectServiceMock.getProjectById).toHaveBeenCalledWith('123');
    expect(component.project()).toEqual(mockProject);
    expect(component.loading()).toBeFalse();
  });

  it('should navigate back to dashboard on goBack()', () => {
    component.goBack();
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should navigate to project parameter on modifyProject()', () => {
    (routeMock.snapshot.paramMap.get as jasmine.Spy).and.returnValue('123');
    fixture.detectChanges();

    component.modifyProject();
    expect(router.navigate).toHaveBeenCalledWith([
      '/project-parameter',
      '123',
      'edit',
    ]);
  });
});
