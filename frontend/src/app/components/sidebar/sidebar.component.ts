import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink],
  template: `
  <aside class="hidden md:block w-64 shrink-0">
    <div class="sticky top-16 p-3">
      <nav class="space-y-1">
        <a routerLink="/" class="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z" fill="currentColor"/></svg>
          <span>Dashboard</span>
        </a>
        <a class="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-400 cursor-not-allowed dark:text-slate-500">
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12h2v7H5v-7zm6-5h2v12h-2V7zm6 3h2v9h-2v-9z" fill="currentColor"/></svg>
          <span>Statistiques</span>
        </a>
        <a class="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-400 cursor-not-allowed dark:text-slate-500">
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M3 12h6l3 8 4-16 3 8h2" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Activité</span>
        </a>
        <a class="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-400 cursor-not-allowed dark:text-slate-500">
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 6v12m6-6H6" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Nouvelle issue</span>
        </a>
      </nav>
    </div>
  </aside>
  `,
})
export class SidebarComponent {}
