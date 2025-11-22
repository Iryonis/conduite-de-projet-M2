import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { ProjectParameterComponent } from '../app/pages/project-parameter/project_parameter.component';
import { AuthService } from '../app/services/auth.service';
import { ProjectService } from '../app/services/project.service';
import { UserService } from '../app/services/user.service';

describe('ProjectParameterComponent', () => {
  let fixture: ComponentFixture<ProjectParameterComponent>;
  let component: ProjectParameterComponent;
  let router: Router;
  let routeMock: any;
  let authMock: any;
  let projectServiceMock: any;
  let userServiceMock: any;

  beforeEach(async () => {
    routeMock = {
      snapshot: {
        paramMap: {
          get: jasmine.createSpy().and.returnValue(null),
        },
      },
    };

    authMock = {
      currentUser: { _id: 'u1', email: 'test@test.com' },
    };

    projectServiceMock = {
      getProjectById: jasmine.createSpy('getProjectById'),
      createProject: jasmine.createSpy('createProject'),
      updateProject: jasmine.createSpy('updateProject'),
    };

    userServiceMock = {
      getAllUsers: jasmine
        .createSpy('getAllUsers')
        .and.returnValue(Promise.resolve([])),
    };

    await TestBed.configureTestingModule({
      imports: [ProjectParameterComponent, RouterTestingModule],
      providers: [
        { provide: ActivatedRoute, useValue: routeMock },
        { provide: AuthService, useValue: authMock },
        { provide: ProjectService, useValue: projectServiceMock },
        { provide: UserService, useValue: userServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    spyOn(router, 'navigateByUrl');

    fixture = TestBed.createComponent(ProjectParameterComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should navigate back to project page in edit mode on cancel()', () => {
    component.isEditMode = true;
    (component as any).projectId = '123';

    component.cancel();

    expect(router.navigate).toHaveBeenCalledWith(['/project', '123']);
  });

  it('should navigate back to dashboard on cancel() when not in edit mode', () => {
    component.isEditMode = false;
    (component as any).projectId = undefined;

    component.cancel();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });
});
