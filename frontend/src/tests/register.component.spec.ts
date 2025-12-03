// src/tests/register.component.spec.ts
/**
 * Test suite for RegisterComponent.
 * Verifies form validation, registration flow, and navigation behavior.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { RegisterComponent } from '../app/pages/register/register.component';
import { AuthService } from '../app/services/auth.service';

describe('RegisterComponent', () => {
  let fixture: ComponentFixture<RegisterComponent>;
  let component: RegisterComponent;
  let authMock: any;
  let router: Router;

  beforeEach(async () => {
    authMock = {
      register: jasmine.createSpy('register'),
      token: null,
    };

    await TestBed.configureTestingModule({
      imports: [RegisterComponent, RouterTestingModule],
      providers: [{ provide: AuthService, useValue: authMock }],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    spyOn(router, 'navigateByUrl');

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show error if fields are empty', async () => {
    const form = { control: { disable: () => {}, enable: () => {} } } as any;

    component.name = '';
    component.email = '';
    component.password = '';
    component.confirmPassword = '';

    await component.submit(form);

    expect(component.error).toBe('Veuillez remplir tous les champs.');
    expect(authMock.register).not.toHaveBeenCalled();
  });

  it('should call register and navigate to home when token is present', async () => {
    const form = {
      control: { disable: jasmine.createSpy(), enable: jasmine.createSpy() },
    } as any;

    component.name = 'John Doe';
    component.email = 'john@example.com';
    component.password = 'password123';
    component.confirmPassword = 'password123';

    authMock.register.and.returnValue(Promise.resolve());
    authMock.token = 'FAKE_TOKEN';

    await component.submit(form);

    expect(authMock.register).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('should redirect to login when no token after register', async () => {
    const form = {
      control: { disable: jasmine.createSpy(), enable: jasmine.createSpy() },
    } as any;

    component.name = 'John Doe';
    component.email = 'john@example.com';
    component.password = 'password123';
    component.confirmPassword = 'password123';

    authMock.register.and.returnValue(Promise.resolve());
    authMock.token = null;

    await component.submit(form);

    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { registered: 1 },
    });
  });
});
