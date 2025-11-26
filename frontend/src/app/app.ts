import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent],
  template: `<nav class="sticky top-0 bg-white border-b border-slate-200 z-10">
      <div class="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <a class="text-blue-600 font-bold text-lg no-underline hover:cursor-pointer" href="/"
          >Issue Tracker</a
        >
        <app-navbar></app-navbar>
      </div>
    </nav>

    <main class="min-h-max box-border">
      <div class="max-w-6xl mx-auto px-4 py-5">
        <router-outlet></router-outlet>
      </div>
    </main> `,
})
export class App {
  protected readonly title = signal('issue-tracker');
}
