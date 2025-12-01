// src/tests/login.component.spec.ts
/**
 * Test suite for LoginComponent.
 * Verifies creation, login submission behavior, navigation, and error handling.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { LoginComponent } from '../app/pages/login/login.component';
import { AuthService } from '../app/services/auth.service';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let authMock: any;
  let router: Router;

  beforeEach(async () => {
    authMock = {
      login: jasmine.createSpy('login'),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent, RouterTestingModule],
      providers: [{ provide: AuthService, useValue: authMock }],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl');

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not call login when form is invalid', async () => {
    const fakeForm = { valid: false } as any;

    await component.submit(fakeForm);

    expect(authMock.login).not.toHaveBeenCalled();
  });

  it('should call AuthService.login and navigate on success', async () => {
    const fakeForm = {
      valid: true,
    } as any;

    component.email = 'test@example.com';
    component.password = 'password123';

    authMock.login.and.returnValue(Promise.resolve());

    await component.submit(fakeForm);

    expect(authMock.login).toHaveBeenCalledWith(
      'test@example.com',
      'password123',
    );
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('should set error message on 401 error', async () => {
    const fakeForm = {
      valid: true,
    } as any;

    component.email = 'test@example.com';
    component.password = 'badpass';

    authMock.login.and.returnValue(Promise.reject({ status: 401 }));

    await component.submit(fakeForm);

    expect(component.error).toBe(
      'Une erreur est survenue. Réessaie dans un instant.',
    );
  });
});
