import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';
import { CommonModule } from '@angular/common';
import { ProjectCardComponent } from '../../components/project_card/project_card.component';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CommonModule, ProjectCardComponent],
  template: `
    <div class="min-h-max bg-gray-50">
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
            <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">Dashboard</h1>
          </div>

          <div class="card w-full">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0">
                <h2 class="text-xl sm:text-2xl font-semibold text-gray-900 mb-2 break-words">
                  Bonjour, {{ auth.currentUser?.name || 'Utilisateur' }}
                </h2>
                <div class="flex items-start sm:items-center gap-2 text-gray-600">
                  <svg
                    class="w-4 h-4 mt-0.5 sm:mt-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <p class="text-sm break-words">
                    Email :
                    <span class="break-all">{{ auth.currentUser?.email || 'non défini' }}</span>
                  </p>
                </div>
              </div>

              <div class="sm:shrink-0">
                <button
                  (click)="handleLogout()"
                  class="btn btn-ghost w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer"
                  aria-label="Se déconnecter"
                >
                  <svg
                    class="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Déconnexion</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        @if (projects.length === 0) {
          <div class="mt-6 sm:mt-8 card">
            <h3 class="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">Vos projets</h3>
            <div class="flex justify-center items-center">
              <button
                (click)="createProject()"
                class="btn btn-ghost justify-center border-2 border-gray-300 my-10 hover:border-gray-400 cursor-pointer active:scale-95"
              >
                Créer nouveau projet
              </button>
            </div>
          </div>
        } @else {
          <div class="mt-6 sm:mt-8 card">
            <div class="flex justify-between items-center my-4 sm:my-8">
              <h3 class="text-lg sm:text-2xl font-semibold text-gray-900 mb-3 sm:mb-4">
                Vos projets
              </h3>

              <button
                (click)="createProject()"
                class="group btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400 cursor-pointer active:scale-95"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="1.5"
                  stroke="currentColor"
                  class="size-6 mr-2 group-hover:rotate-90 transition-transform duration-200"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>

                Créer nouveau projet
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              @for (p of projects; track p._id) {
                <app-project-card [project]="p"></app-project-card>
              }
              <div class="flex justify-center items-center">
                <button
                  (click)="createProject()"
                  class="group btn btn-ghost justify-center border-2 border-gray-300 my-10 hover:border-gray-400 cursor-pointer active:scale-95"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke-width="1.5"
                    stroke="currentColor"
                    class="size-6 mr-2 group-hover:rotate-90 transition-transform duration-200"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M12 4.5v15m7.5-7.5h-15"
                    />
                  </svg>

                  Créer nouveau projet
                </button>
              </div>
            </div>
          </div>
        }
      </main>
    </div>
  `,
})
export class DashboardComponent {
  auth = inject(AuthService);
  projectService = inject(ProjectService);
  private router = inject(Router);
  projects: any[] = [];

  async ngOnInit() {
    // S'abonner aux changements de projets pour les mises à jour en temps réel
    this.projectService.getProjects().subscribe((projects) => {
      this.projects = projects;
    });

    // Charger les projets initialement
    await this.projectService.fetchUserProjects();
  }

  createProject() {
    this.router.navigate(['/project-parameter', 'new']);
  }

  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
