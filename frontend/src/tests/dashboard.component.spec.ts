import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { DashboardComponent } from '../app/pages/dashboard/dashboard.component';
import { AuthService } from '../app/services/auth.service';
import { ProjectService, Project } from '../app/services/project.service';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let component: DashboardComponent;
  let authMock: any;
  let projectServiceMock: any;
  let router: Router;

  beforeEach(async () => {
    authMock = {
      logout: jasmine.createSpy('logout'),
      currentUser: { _id: 'u1', name: 'Test User' },
    };

    projectServiceMock = {
      fetchUserProjects: jasmine
        .createSpy('fetchUserProjects')
        .and.returnValue(Promise.resolve([] as Project[])),
      getProjects: jasmine.createSpy('getProjects').and.returnValue({
        subscribe: (callback: (_projects: Project[]) => void) => {
          callback([]);
          return { unsubscribe: () => {} };
        },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent, RouterTestingModule],
      providers: [
        { provide: AuthService, useValue: authMock },
        { provide: ProjectService, useValue: projectServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    spyOn(router, 'navigateByUrl');

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should load projects on init', async () => {
    const mockProjects: Project[] = [
      { id: '1', name: 'Project A' } as any,
      { id: '2', name: 'Project B' } as any,
    ];

    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    fixture.detectChanges();
    await fixture.whenStable();

    expect(projectServiceMock.fetchUserProjects).toHaveBeenCalled();
    expect(component.projects).toEqual(mockProjects);
  });

  it('should navigate to project parameter on createProject()', () => {
    component.createProject();
    expect(router.navigate).toHaveBeenCalledWith(['/project-parameter', 'new']);
  });

  it('should logout and navigate to login on handleLogout()', () => {
    component.handleLogout();
    expect(authMock.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
