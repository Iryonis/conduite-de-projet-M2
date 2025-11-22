import { TestBed } from '@angular/core/testing';
import { ThemeService, Theme } from '../app/services/theme.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    // reset DOM + localStorage entre chaque test
    localStorage.clear();
    document.documentElement.className = '';

    // Stub de matchMedia pour stabiliser le comportement
    if (typeof window !== 'undefined' && 'matchMedia' in window) {
      spyOn(window, 'matchMedia').and.returnValue({
        matches: false, // => le service choisira 'light' par défaut
        media: '(prefers-color-scheme: dark)',
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      } as MediaQueryList);
    }

    TestBed.configureTestingModule({
      providers: [ThemeService],
    });

    TestBed.runInInjectionContext(() => {
      service = TestBed.inject(ThemeService);
    });
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should use light theme by default when nothing in localStorage', () => {
    expect(service.theme()).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBeFalse();
  });

  it('toggle() should switch theme and update DOM + localStorage', () => {
    const initial = service.theme();

    service.toggle();
    // 💡 on force l’exécution de l’effect qui écrit dans localStorage + DOM
    TestBed.flushEffects();

    const next = service.theme();

    expect(next).not.toBe(initial);
    expect(localStorage.getItem('theme')).toBe(next);

    const hasDarkClass = document.documentElement.classList.contains('dark');
    if (next === 'dark') {
      expect(hasDarkClass).toBeTrue();
    } else {
      expect(hasDarkClass).toBeFalse();
    }
  });

  it('set() should force the given theme', () => {
    service.set('dark');
    // 💡 idem : on exécute l’effect avant de vérifier
    TestBed.flushEffects();

    expect(service.theme()).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBeTrue();
  });
});
