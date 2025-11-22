import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService, Project } from '../../services/project.service';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-project-dashboard',
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-50">
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        @if (loading) {
          <div class="flex justify-between items-center h-64">
            <div class="text-lg text-gray-600">Chargement...</div>
          </div>
        } @else if (error) {
          <div class="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p class="text-red-800">{{ error }}</p>
            <button (click)="goBack()" class="mt-2 btn btn-ghost text-sm">
              Retour au dashboard
            </button>
          </div>
        } @else if (project) {
          <!-- Header du projet -->
          <div class="mb-6 sm:mb-8">
            <div class="flex items-center gap-3 mb-4">
              <button
                (click)="goBack()"
                class="p-2 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <h1 class="text-3xl sm:text-4xl font-bold text-gray-900 break-all">
                {{ project.name }}
              </h1>
              <div class="ml-auto">
                @if (isOwner) {
                  <span class="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >Propriétaire</span
                  >
                } @else {
                  <span class="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                    >Membre</span
                  >
                }
                <h4
                  class="px-2 py-1 my-2 bg-blue-100 text-blue-800 text-sm text-center rounded-full"
                  [class.bg-green-100]="project.status === 'active'"
                  [class.text-green-800]="project.status === 'active'"
                  [class.bg-yellow-100]="project.status === 'on_hold'"
                  [class.text-yellow-800]="project.status === 'on_hold'"
                  [class.bg-red-100]="project.status === 'archived'"
                  [class.text-red-800]="project.status === 'archived'"
                >
                  {{
                    project.status === 'active'
                      ? 'Actif'
                      : project.status === 'on_hold'
                        ? 'En attente'
                        : project.status === 'archived'
                          ? 'Archivé'
                          : 'Statut inconnu'
                  }}
                </h4>
              </div>
            </div>

            <div class="card">
              <h2 class="text-xl font-semibold text-gray-900 mb-2">Description</h2>
              <p class="text-gray-600 break-all">
                {{ project.description || 'Aucune description disponible.' }}
              </p>
            </div>
          </div>

          <!-- Statistiques du projet -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Membres</h3>
              <p class="text-3xl font-bold text-blue-600">{{ project.members?.length || 0 }}</p>
            </div>
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Tâches</h3>
              <p class="text-3xl font-bold text-green-600">0</p>
            </div>
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Progression</h3>
              <p class="text-3xl font-bold text-orange-600">0%</p>
            </div>
          </div>

          <!-- Actions du projet -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Gestion des issues</h3>
              <div class="flex flex-col justify-between gap-10">
                <button (click)="createIssue()" class="btn btn-primary w-full group">
                  <svg
                    class="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-200"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  Nouvelle issue
                </button>
                <button (click)="viewAllIssues()" class="btn btn-ghost w-full">
                  Voir toutes les issues
                </button>
              </div>
            </div>

            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Paramètres</h3>
              <div class="space-y-2">
                <p>
                  Dernière modification le :
                  {{ project.updatedAt | date: 'dd MMMM yyyy à HH:mm' : undefined : 'fr' }}
                </p>
                @if (isOwner) {
                  <button class="btn btn-ghost w-full cursor-pointer" (click)="modifyProject()">
                    Modifier le projet
                  </button>
                  <button (click)="confirmDelete()" class="btn btn-danger w-full">
                    Supprimer le projet
                  </button>
                } @else {
                  <button (click)="confirmDelete()" class="btn btn-danger w-full">
                    Quitter le projet
                  </button>
                }
                <label id="delete_bar_label" class="text-sm text-gray-600 hidden"
                  >Êtes-vous sûr ? L'action est définitive.</label
                >
                <div id="delete_bar_container" class="w-full hidden mt-2">
                  <div
                    id="delete_bar_fill"
                    class="h-2 w-0 bg-red-500 rounded-full"
                    style="transition: width 3s linear;"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        }
      </main>
    </div>
  `,
})
export class ProjectDashboardComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private projectService = inject(ProjectService);
  private projectId: string | null = null;
  private deleteTimer?: number;
  private animationInProgress = false;
  private canDelete: boolean = false;

  project: Project | null = null;
  loading = true;
  error = '';

  get isOwner(): boolean {
    return this.project?.owner?._id === this.auth.currentUser?._id;
  }

  /**
   * Fetch project data on init.
   * @returns Promise<void>
   */
  async ngOnInit() {
    this.projectId = this.route.snapshot.paramMap.get('id');
    if (!this.projectId) {
      this.error = 'ID de projet manquant';
      this.loading = false;
      return;
    }

    try {
      this.project = await this.projectService.getProjectById(this.projectId);
    } catch (err: any) {
      this.error = err.message || 'Erreur lors du chargement du projet';
    } finally {
      this.loading = false;
    }
  }

  /**
   * Navigate back to the dashboard.
   * @returns void
   */
  goBack() {
    this.router.navigate(['/dashboard']);
  }

  /**
   * Navigate to the project modification page.
   * @returns void
   */
  modifyProject() {
    this.router.navigate(['/project-parameter', this.projectId, 'edit']);
  }

  /**
   * Navigate to create a new issue.
   * @returns void
   */
  createIssue() {
    this.router.navigate(['/project', this.projectId, 'issues', 'new']);
  }

  /**
   * Navigate to view all issues.
   * @returns void
   */
  viewAllIssues() {
    this.router.navigate(['/project', this.projectId, 'issues']);
  }

  /**
   * Function using an animation to let the user a few seconds to confirm deletion.
   * @returns void
   */
  private waitConfirmation() {
    if (this.animationInProgress) return;

    const container = document.getElementById('delete_bar_container') as HTMLDivElement | null;
    const fill = document.getElementById('delete_bar_fill') as HTMLDivElement | null;
    const bar_label = document.getElementById('delete_bar_label') as HTMLLabelElement | null;
    const delete_button = document.querySelector('.btn-danger') as HTMLButtonElement | null;

    if (!container || !fill || !bar_label) {
      return;
    }

    // Prepare animation
    container.classList.remove('hidden');
    bar_label.classList.remove('hidden');
    fill.style.transition = 'none';
    fill.style.width = '0%';

    // force reflow pour garantir que la transition s'appliquera
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    fill.offsetWidth;

    // Start animation (3s)
    fill.style.transition = 'width 3s linear';
    fill.style.width = '100%';

    // Disable the button during the animation
    delete_button?.setAttribute('disabled', 'true');
    delete_button?.classList.add('btn-disabled');

    this.animationInProgress = true;
    this.canDelete = false;

    // Timer for the end of the animation
    this.deleteTimer = window.setTimeout(() => {
      this.animationInProgress = false;
      this.canDelete = true;
      delete_button?.removeAttribute('disabled');
      delete_button?.classList.remove('btn-disabled');
      bar_label.textContent = 'Cliquez à nouveau pour confirmer';
    }, 3000); // 3s
  }

  /**
   * Function that first confirms deletion/leaving of the project, then executes it on second call.
   * @returns void
   */
  async confirmDelete() {
    if (!this.canDelete) {
      this.waitConfirmation();
      return;
    }

    // Reset visual
    const container = document.getElementById('delete_bar_container') as HTMLDivElement | null;
    const fill = document.getElementById('delete_bar_fill') as HTMLDivElement | null;
    const bar_label = document.getElementById('delete_bar_label') as HTMLLabelElement | null;

    if (this.deleteTimer) {
      clearTimeout(this.deleteTimer);
      this.deleteTimer = undefined;
    }

    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '0%';
    }
    container?.classList.add('hidden');
    bar_label?.classList.add('hidden');

    // Actual deletion / leaving
    try {
      if (this.isOwner) {
        if (this.projectId) {
          await this.projectService.deleteProject(this.projectId);
        }
      } else {
        if (this.projectId) {
          await this.projectService.removeMember(this.projectId, this.auth.currentUser?._id || '');
        }
      }
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.error = err.message || 'Erreur lors de la suppression';
    }
  }

  /**
   * Cleanup on destroy
   */
  ngOnDestroy() {
    if (this.deleteTimer) {
      clearTimeout(this.deleteTimer);
      this.deleteTimer = undefined;
    }
  }
}
