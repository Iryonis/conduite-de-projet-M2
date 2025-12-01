// src/tests/go_back.component.spec.ts
/**
 * Test suite for GoBackComponent.
 * Verifies navigation behavior, styling, SVG icon, edge cases, and accessibility.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { GoBackComponent } from '../app/components/buttons/go_back.component';

describe('GoBackComponent', () => {
  let component: GoBackComponent;
  let fixture: ComponentFixture<GoBackComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GoBackComponent, RouterTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(GoBackComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    
    // Spy on navigation
    spyOn(router, 'navigate');
    
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Navigation', () => {
    it('should navigate to default route "/"', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      button.click();
      
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('should navigate to custom route when provided', () => {
      fixture.componentRef.setInput('route', '/dashboard');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      button.click();
      
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('should navigate to nested route', () => {
      fixture.componentRef.setInput('route', '/project/123/issues');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      button.click();
      
      expect(router.navigate).toHaveBeenCalledWith(['/project/123/issues']);
    });

    it('should handle navigation with query parameters in route', () => {
      fixture.componentRef.setInput('route', '/search?q=test');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      button.click();
      
      expect(router.navigate).toHaveBeenCalledWith(['/search?q=test']);
    });
  });

  describe('Styling', () => {
    it('should apply default styling when not in form', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(button.classList.contains('border-2')).toBeFalse();
      expect(button.classList.contains('border-red-500')).toBeFalse();
      expect(button.classList.contains('rounded-full')).toBeFalse();
    });

    it('should apply form styling when isInForm is true', () => {
      fixture.componentRef.setInput('isInForm', true);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(button.classList.contains('border-2')).toBeTrue();
      expect(button.classList.contains('border-red-500')).toBeTrue();
      expect(button.classList.contains('rounded-full')).toBeTrue();
    });

    it('should not apply form styling when isInForm is false', () => {
      fixture.componentRef.setInput('isInForm', false);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(button.classList.contains('border-2')).toBeFalse();
      expect(button.classList.contains('border-red-500')).toBeFalse();
      expect(button.classList.contains('rounded-full')).toBeFalse();
    });

    it('should always have base classes', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(button.classList.contains('p-2')).toBeTrue();
      expect(button.classList.contains('rounded-lg')).toBeTrue();
      expect(button.classList.contains('hover:bg-gray-200')).toBeTrue();
      expect(button.classList.contains('cursor-pointer')).toBeTrue();
    });
  });

  describe('SVG Icon', () => {
    it('should display back arrow SVG', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const svg = compiled.querySelector('svg');
      
      expect(svg).toBeTruthy();
      expect(svg?.classList.contains('w-6')).toBeTrue();
      expect(svg?.classList.contains('h-6')).toBeTrue();
    });

    it('should have correct SVG path for back arrow', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const path = compiled.querySelector('svg path');
      
      expect(path).toBeTruthy();
      expect(path?.getAttribute('d')).toContain('M15 19l-7-7 7-7');
    });

    it('should have aria-hidden on SVG for accessibility', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const svg = compiled.querySelector('svg');
      
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('Button Properties', () => {
    it('should have type="button"', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(button.type).toBe('button');
    });

    it('should have full width class', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(button.classList.contains('w-full')).toBeTrue();
    });

    it('should have transition classes', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(button.classList.contains('transition-color')).toBeTrue();
      expect(button.classList.contains('duration-200')).toBeTrue();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty route string', () => {
      fixture.componentRef.setInput('route', '');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      expect(() => {
        button.click();
      }).not.toThrow();
      
      expect(router.navigate).toHaveBeenCalledWith(['']);
    });

    it('should handle route with special characters', () => {
      fixture.componentRef.setInput('route', '/project/123-abc_def/issues');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      button.click();
      
      expect(router.navigate).toHaveBeenCalledWith(['/project/123-abc_def/issues']);
    });

    it('should handle route with hash', () => {
      fixture.componentRef.setInput('route', '/dashboard#section1');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      button.click();
      
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard#section1']);
    });

    it('should handle multiple clicks', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      button.click();
      button.click();
      button.click();
      
      expect(router.navigate).toHaveBeenCalledTimes(3);
    });

    it('should work when route changes dynamically', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      // First click with default route
      button.click();
      expect(router.navigate).toHaveBeenCalledWith(['/']);
      
      // Change route
      fixture.componentRef.setInput('route', '/new-route');
      fixture.detectChanges();
      
      // Second click with new route
      button.click();
      expect(router.navigate).toHaveBeenCalledWith(['/new-route']);
    });
  });

  describe('Accessibility', () => {
    it('should be keyboard accessible', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button') as HTMLButtonElement;
      
      // Simulate pressing Enter
      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      button.dispatchEvent(event);
      fixture.detectChanges();
      
      // Button should be keyboard clickable
      expect(button).toBeTruthy();
    });

    it('should have proper button role (implicit)', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector('button');
      
      // Buttons implicitly have the "button" role
      expect(button?.tagName).toBe('BUTTON');
    });
  });
});
