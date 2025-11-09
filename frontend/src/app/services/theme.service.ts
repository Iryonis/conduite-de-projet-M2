import { Injectable, effect, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private storageKey = 'theme';
  theme = signal<Theme>(this.readTheme());

  constructor() {
    // apply immediately on load
    this.apply(this.theme());
    // persist + apply on change
    effect(() => {
      const t = this.theme();
      try { localStorage.setItem(this.storageKey, t); } catch {}
      this.apply(t);
    });
  }

  private readTheme(): Theme {
    try {
      const saved = localStorage.getItem(this.storageKey) as Theme | null;
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  toggle() {
    this.theme.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  set(t: Theme) { this.theme.set(t); }

  private apply(t: Theme) {
    const root = document.documentElement;
    if (t === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
}
