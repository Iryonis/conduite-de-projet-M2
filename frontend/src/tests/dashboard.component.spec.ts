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
    // Arrange: Mock project data
    const mockProjects: Project[] = [
      { id: '1', name: 'Project A' } as any,
      { id: '2', name: 'Project B' } as any,
    ];

    // Mock getProjects() observable to return mock data
    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    // Act: Initialize component
    fixture.detectChanges();
    await fixture.whenStable();

    // Assert: Verify fetchUserProjects was called
    expect(projectServiceMock.fetchUserProjects).toHaveBeenCalled();
    
    // FIXED: Access the signal value using ()
    expect(component.allProjects()).toEqual(mockProjects);
  });

  it('should navigate to project parameter on createProject()', () => {
    // Act: Call createProject method
    component.createProject();
    
    // Assert: Verify navigation was called with correct route
    expect(router.navigate).toHaveBeenCalledWith(['/project-parameter', 'new']);
  });

  it('should logout and navigate to login on handleLogout()', () => {
    // Act: Call handleLogout method
    component.handleLogout();
    
    // Assert: Verify logout was called and navigation occurred
    expect(authMock.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should update pagination when projects change', async () => {
    // Arrange: Create mock projects (more than itemsPerPage)
    const mockProjects: Project[] = Array.from({ length: 15 }, (_, i) => ({
      id: `project-${i}`,
      name: `Project ${i}`,
    })) as any;

    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    // Act: Initialize component
    fixture.detectChanges();
    await fixture.whenStable();

    // Assert: Check total projects and pagination
    expect(component.totalProjects()).toBe(15);
    expect(component.totalPages()).toBe(2); // 15 projects / 9 per page = 2 pages
    expect(component.paginatedProjects().length).toBe(9); // First page should show 9
  });

  it('should navigate to next page correctly', async () => {
    // Arrange: Create enough projects for multiple pages
    const mockProjects: Project[] = Array.from({ length: 15 }, (_, i) => ({
      id: `project-${i}`,
      name: `Project ${i}`,
    })) as any;

    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    fixture.detectChanges();
    await fixture.whenStable();

    // Act: Navigate to next page
    component.nextPage();

    // Assert: Verify current page is now 2
    expect(component.currentPage()).toBe(2);
    expect(component.paginatedProjects().length).toBe(6); // Remaining projects on page 2
  });

  it('should navigate to previous page correctly', async () => {
    // Arrange: Create enough projects for multiple pages
    const mockProjects: Project[] = Array.from({ length: 15 }, (_, i) => ({
      id: `project-${i}`,
      name: `Project ${i}`,
    })) as any;

    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    fixture.detectChanges();
    await fixture.whenStable();

    // Act: Go to page 2 first, then go back
    component.nextPage();
    expect(component.currentPage()).toBe(2);
    
    component.previousPage();

    // Assert: Verify we're back on page 1
    expect(component.currentPage()).toBe(1);
    expect(component.paginatedProjects().length).toBe(9);
  });

  it('should go to specific page correctly', async () => {
    // Arrange: Create enough projects for multiple pages
    const mockProjects: Project[] = Array.from({ length: 20 }, (_, i) => ({
      id: `project-${i}`,
      name: `Project ${i}`,
    })) as any;

    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    fixture.detectChanges();
    await fixture.whenStable();

    // Act: Go directly to page 2
    component.goToPage(2);

    // Assert: Verify current page is 2
    expect(component.currentPage()).toBe(2);
  });

  it('should not navigate beyond last page', async () => {
    // Arrange: Create projects for exactly 1 page
    const mockProjects: Project[] = Array.from({ length: 5 }, (_, i) => ({
      id: `project-${i}`,
      name: `Project ${i}`,
    })) as any;

    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    fixture.detectChanges();
    await fixture.whenStable();

    // Act: Try to go to next page
    component.nextPage();

    // Assert: Should stay on page 1 (can't go beyond)
    expect(component.currentPage()).toBe(1);
  });

  it('should not navigate before first page', () => {
    // Act: Try to go to previous page when already on page 1
    component.previousPage();

    // Assert: Should stay on page 1 (can't go before)
    expect(component.currentPage()).toBe(1);
  });

  it('should generate correct page numbers', async () => {
    // Arrange: Create enough projects for many pages
    const mockProjects: Project[] = Array.from({ length: 100 }, (_, i) => ({
      id: `project-${i}`,
      name: `Project ${i}`,
    })) as any;

    projectServiceMock.getProjects.and.returnValue({
      subscribe: (callback: (_projects: Project[]) => void) => {
        callback(mockProjects);
        return { unsubscribe: () => {} };
      },
    });

    projectServiceMock.fetchUserProjects.and.returnValue(Promise.resolve(mockProjects));

    fixture.detectChanges();
    await fixture.whenStable();

    // Act: Go to page 5
    component.goToPage(5);

    // Assert: Check page numbers include ellipsis
    const pageNumbers = component.pageNumbers();
    expect(pageNumbers).toContain(1); // First page always shown
    expect(pageNumbers).toContain('...'); // Ellipsis for skipped pages
    expect(pageNumbers).toContain(5); // Current page
  });
});