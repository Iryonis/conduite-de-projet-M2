// src/tests/project-card.component.spec.ts
/**
 * Test suite for ProjectCardComponent.
 * Verifies rendering, navigation behavior, and handling of missing IDs.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { ProjectCardComponent } from '../app/components/project_card/project_card.component';
import { AuthService } from '../app/services/auth.service';
import { Project } from '../app/services/project.service';

describe('ProjectCardComponent', () => {
  let fixture: ComponentFixture<ProjectCardComponent>;
  let component: ProjectCardComponent;
  let router: Router;
  let navigateSpy: jasmine.Spy;
  let authMock: any;

  const createProject = (partial: Partial<Project> = {}): Project =>
    ({
      _id: undefined,
      id: undefined,
      name: 'Projet test',
      description: 'Description par défaut',
      owner: undefined,
      status: 'active',
      ...partial,
    } as any);

  beforeEach(async () => {
    authMock = {
      currentUser: { _id: 'user-1' },
      logout: jasmine.createSpy('logout'),
    };

    await TestBed.configureTestingModule({
      imports: [ProjectCardComponent, RouterTestingModule],
      providers: [{ provide: AuthService, useValue: authMock }],
    }).compileComponents();

    router = TestBed.inject(Router);
    navigateSpy = spyOn(router, 'navigate');

    fixture = TestBed.createComponent(ProjectCardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should display project name', () => {
    component.project = createProject({ name: 'Mon projet' });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const title = compiled.querySelector('h4');
    expect(title?.textContent).toContain('Mon projet');
  });

  it('should navigate using _id if present', () => {
    component.project = createProject({ _id: '123' as any });
    fixture.detectChanges();

    component.handleProjectClick();

    expect(navigateSpy).toHaveBeenCalledWith(['/project', '123']);
  });

  it('should navigate using id if _id is missing', () => {
    component.project = createProject({
      _id: undefined as any,
      id: 'abc' as any,
    });
    fixture.detectChanges();

    component.handleProjectClick();

    expect(navigateSpy).toHaveBeenCalledWith(['/project', 'abc']);
  });

  it('should not navigate if no id is provided', () => {
    component.project = createProject({
      _id: undefined as any,
      id: undefined as any,
    });
    fixture.detectChanges();

    component.handleProjectClick();

    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
