import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';

interface User {
  _id?: string;
  name: string;
  email: string;
}

@Component({
  standalone: true,
  selector: 'app-create-project',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-gray-50">
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="mb-6 sm:mb-8">
          <div class="flex items-center gap-3 mb-4">
            <svg
              class="w-7 h-7 sm:w-8 sm:h-8 text-blue-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">Créer un projet</h1>
          </div>

          <div class="card w-full">
            <form (ngSubmit)="submit()" class="space-y-6">
              <div>
                <label class="label" for="name">Nom du projet</label>
                <input
                  id="name"
                  name="name"
                  class="input w-full"
                  [(ngModel)]="name"
                  required
                  minlength="2"
                  [disabled]="loading"
                  autocomplete="off"
                />
              </div>

              <div>
                <label class="label" for="description">Description</label>
                <textarea
                  id="description"
                  name="description"
                  class="input w-full min-h-[100px] resize-vertical"
                  [(ngModel)]="description"
                  [disabled]="loading"
                ></textarea>
              </div>

              <div>
                <label class="label" for="user-search">Ajouter des utilisateurs</label>
                <div class="relative">
                  <input
                    id="user-search"
                    name="user-search"
                    class="input w-full"
                    placeholder="Rechercher par nom ou email..."
                    [(ngModel)]="searchQuery"
                    (ngModelChange)="onSearchChange()"
                    [disabled]="loading"
                    autocomplete="off"
                  />
                  @if (usersResults.length && searchQuery) {
                    <div
                      class="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded shadow-sm max-h-44 overflow-auto"
                    >
                      @for (u of usersResults; track u.email) {
                        <button
                          type="button"
                          (click)="addUser(u)"
                          class="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center justify-between"
                        >
                          <div>
                            <div class="text-sm font-medium text-slate-900">{{ u.name }}</div>
                            <div class="text-xs text-slate-500">{{ u.email }}</div>
                          </div>
                          <div class="text-sm text-blue-600">Ajouter</div>
                        </button>
                      }
                    </div>
                  }
                </div>

                <div class="mt-3 flex flex-wrap gap-2">
                  <span
                    *ngFor="let u of selectedUsers"
                    class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-sm"
                  >
                    <span class="font-medium">{{ u.name }}</span>
                    <button type="button" (click)="removeUser(u)" class="text-xs text-red-600">
                      ×
                    </button>
                  </span>
                  <div *ngIf="!selectedUsers.length" class="text-xs text-slate-500">
                    Aucun utilisateur ajouté
                  </div>
                </div>
              </div>

              <div *ngIf="error" class="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p class="text-sm text-red-800">{{ error }}</p>
              </div>

              <div class="flex items-center gap-3">
                <button
                  class="btn btn-primary cursor-pointer"
                  type="submit"
                  [disabled]="loading || name.trim().length < 2"
                >
                  {{ loading ? 'Création...' : 'Créer le projet' }}
                </button>
                <button type="button" class="btn btn-ghost cursor-pointer" (click)="cancel()">
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class CreateProjectComponent {
  private http = inject(HttpClient);
  auth = inject(AuthService);
  projectService = inject(ProjectService);
  private router = inject(Router);

  name = '';
  description = '';
  searchQuery = '';
  usersResults: User[] = [];
  selectedUsers: User[] = [];
  loading = false;
  error = '';

  private searchTimer?: any;

  onSearchChange() {
    this.error = '';
    if (this.searchTimer) clearTimeout(this.searchTimer);
    const q = this.searchQuery?.trim();
    if (!q) {
      this.usersResults = [];
      return;
    }
    this.searchTimer = setTimeout(() => this.searchUsers(q), 300);
  }

  private searchUsers(q: string) {
    // Appelle l'API /api/users?query=... si disponible, sinon simple fallback mock
    this.http.get<User[]>(`/api/users?query=${encodeURIComponent(q)}`).subscribe({
      next: (res) => {
        // filtrer pour exclure les déjà sélectionnés
        const ids = new Set(this.selectedUsers.map((u) => u.email));
        this.usersResults = res.filter((u) => !ids.has(u.email));
      },
      error: (err: HttpErrorResponse) => {
        // pas bloquant : on vide la liste et loggue l'erreur
        console.error('search users error', err);
        this.usersResults = [];
      },
    });
  }

  addUser(u: User) {
    if (!this.selectedUsers.find((s) => s.email === u.email)) {
      this.selectedUsers.push(u);
    }
    this.searchQuery = '';
    this.usersResults = [];
  }

  removeUser(u: User) {
    this.selectedUsers = this.selectedUsers.filter((s) => s.email !== u.email);
  }

  async submit() {
    if (this.loading) return;
    this.error = '';
    if (!this.name.trim()) {
      this.error = 'Le nom du projet est requis.';
      return;
    }
    this.loading = true;
    const body = {
      name: this.name.trim(),
      description: this.description.trim(),
      members: this.selectedUsers.map((u) => u.email), // adapter selon backend (ids ou emails)
    };
    try {
      await this.projectService.createProject(body.name, body.description, body.members);
      await this.router.navigateByUrl('/dashboard');
    } catch (err: any) {
      console.error('create project error', err);
      if (err?.error?.message) this.error = err.error.message;
      else if (err?.status === 400 && err?.error?.errors) {
        this.error = (err.error.errors || [])
          .map((e: any) => `${e.field}: ${e.message}`)
          .join('; ');
      } else {
        this.error = 'Erreur lors de la création du projet.';
      }
    } finally {
      this.loading = false;
    }
  }

  cancel() {
    this.router.navigateByUrl('/dashboard');
  }

  handleLogout() {
    this.auth.logout?.();
    this.router.navigate(['/login']);
  }
}
