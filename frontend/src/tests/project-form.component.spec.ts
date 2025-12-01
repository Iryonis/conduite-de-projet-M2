// src/tests/project-form.component.spec.ts
/**
 * Test suite for ProjectFormComponent.
 * Verifies creation/edit modes, form validation, submission, and error handling.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { ProjectFormComponent } from '../app/pages/project-form/project-form.component';
import { AuthService } from '../app/services/auth.service';
import { ProjectService } from '../app/services/project.service';
import { UserService } from '../app/services/user.service';

describe('ProjectFormComponent', () => {
  let fixture: ComponentFixture<ProjectFormComponent>;
  let component: ProjectFormComponent;
  let authMock: any;
  let projectServiceMock: any;
  let userServiceMock: any;
  let router: Router;
  let routeMock: any;

  beforeEach(async () => {
    authMock = {
      currentUser: { _id: 'u1', name: 'Test User', email: 'test@test.com' },
    };

    projectServiceMock = {
      createProject: jasmine.createSpy('createProject'),
      updateProject: jasmine.createSpy('updateProject'),
      getProjectById: jasmine.createSpy('getProjectById'),
      addMember: jasmine.createSpy('addMember'),
      removeMember: jasmine.createSpy('removeMember'),
      updateDocumentation: jasmine.createSpy('updateDocumentation'),
    };

    userServiceMock = {
      getAllUsers: jasmine
        .createSpy('getAllUsers')
        .and.returnValue(Promise.resolve([])),
    };

    routeMock = {
      snapshot: {
        paramMap: {
          get: jasmine.createSpy('get').and.returnValue(null),
        },
      },
    };

    await TestBed.configureTestingModule({
      imports: [
        ProjectFormComponent,
        RouterTestingModule,
        HttpClientTestingModule,
      ],
      providers: [
        { provide: AuthService, useValue: authMock },
        { provide: ProjectService, useValue: projectServiceMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: ActivatedRoute, useValue: routeMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    spyOn(router, 'navigateByUrl');

    fixture = TestBed.createComponent(ProjectFormComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should be in creation mode when no project id', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.isEditMode()).toBeFalse();
  });

  it('should be in edit mode when project id is present', async () => {
    (routeMock.snapshot.paramMap.get as jasmine.Spy).and.returnValue('123');

    projectServiceMock.getProjectById.and.returnValue(
      Promise.resolve({
        _id: '123',
        name: 'Test Project',
        description: 'Test Description',
        owner: { _id: 'u1' },
        members: [],
        status: 'active',
      }),
    );

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.isEditMode()).toBeTrue();
    expect(component.name).toBe('Test Project');
  });

  it('should not submit when name is empty', async () => {
    component.name = '';
    fixture.detectChanges();

    await component.submit();

    expect(component.error).toBe('Le nom du projet est requis.');
    expect(projectServiceMock.createProject).not.toHaveBeenCalled();
  });

  it('should create project on submit in creation mode', async () => {
    component.name = 'New Project';
    component.description = 'New Description';
    component.selectedUsers = [];

    projectServiceMock.createProject.and.returnValue(
      Promise.resolve({ _id: '123', id: '123', name: 'New Project' }),
    );

    projectServiceMock.updateDocumentation.and.returnValue(
      Promise.resolve(),
    );

    await component.submit();

    expect(projectServiceMock.createProject).toHaveBeenCalledWith(
      'New Project',
      'New Description',
      [],
    );
  });

  it('should update project on submit in edit mode', async () => {
    (routeMock.snapshot.paramMap.get as jasmine.Spy).and.returnValue('123');

    projectServiceMock.getProjectById.and.returnValue(
      Promise.resolve({
        _id: '123',
        name: 'Old Name',
        description: 'Old Description',
        owner: { _id: 'u1' },
        members: [],
        status: 'active',
      }),
    );

    fixture.detectChanges();
    await fixture.whenStable();

    component.name = 'Updated Project';
    component.description = 'Updated Description';

    projectServiceMock.updateProject.and.returnValue(
      Promise.resolve({ _id: '123', name: 'Updated Project' }),
    );

    projectServiceMock.updateDocumentation.and.returnValue(
      Promise.resolve(),
    );

    await component.submit();

    expect(projectServiceMock.updateProject).toHaveBeenCalledWith('123', {
      name: 'Updated Project',
      description: 'Updated Description',
      status: 'active',
    });
  });

  it('should handle error on submit', async () => {
    component.name = 'Test Project';
    component.selectedUsers = [];

    projectServiceMock.createProject.and.returnValue(
      Promise.reject({ message: 'Error creating project' }),
    );

    await component.submit();

    expect(component.error).toContain('Error creating project');
  });
});
