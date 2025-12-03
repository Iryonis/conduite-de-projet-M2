// src/tests/navbar.component.spec.ts
/**
 * Test suite for NavbarComponent.
 * Verifies rendering of guest links and logout behavior.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { NavbarComponent } from '../app/components/navbar/navbar.component';
import { AuthService } from '../app/services/auth.service';

describe('NavbarComponent', () => {
  let fixture: ComponentFixture<NavbarComponent>;
  let component: NavbarComponent;
  let authMock: { logout: jasmine.Spy };
  let router: Router;

  beforeEach(async () => {
    authMock = {
      logout: jasmine.createSpy('logout'),
    } as any;

    await TestBed.configureTestingModule({
      imports: [NavbarComponent, RouterTestingModule],
      providers: [{ provide: AuthService, useValue: authMock }],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display guest links when not logged in', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';
    expect(text).toContain('Se connecter');
    expect(text).toContain('Créer un compte');
  });

  it('should call logout when logout is triggered', () => {
    component.logout();
    expect(authMock.logout).toHaveBeenCalled();
  });
});
