import { Component, inject, OnInit, signal, ElementRef, viewChild, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService, Project } from '../../services/project.service';
import { CommonModule } from '@angular/common';
import { NewIssueComponent } from '../../components/buttons/new_issue.component';
import { NewTaskComponent } from '../../components/buttons/new_task.component';
import { GoBackComponent } from '../../components/buttons/go_back.component';

@Component({
  standalone: true,
  selector: 'app-project-dashboard',
  imports: [CommonModule, NewIssueComponent, NewTaskComponent, GoBackComponent],
  template: `
    <div class="min-h-screen bg-gray-50">
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        @if (loading()) {
          <div class="flex justify-between items-center h-64">
            <div class="text-lg text-gray-600">Chargement...</div>
          </div>
        } @else if (error()) {
          <div class="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p class="text-red-800">{{ error() }}</p>
            <button (click)="goBack()" class="mt-2 btn btn-ghost text-sm">
              Retour au dashboard
            </button>
          </div>
        } @else if (project()) {
          <!-- Header du projet -->
          <div class="mb-6 sm:mb-8">
            <div class="flex items-center gap-3 mb-4">
              <app-go-back [route]="backRoute"></app-go-back>
              <h1 class="text-3xl sm:text-4xl font-bold text-gray-900 break-all">
                {{ project()!.name }}
              </h1>
              <div class="ml-auto flex flex-col items-end gap-2">
                @if (isOwner()) {
                  <span class="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >Propriétaire</span
                  >
                } @else {
                  <span class="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                    >Membre</span
                  >
                }
                <h4
                  class="px-2 py-1 bg-blue-100 text-blue-800 text-sm text-center rounded-full"
                  [class.bg-green-100]="project()!.status === 'active'"
                  [class.text-green-800]="project()!.status === 'active'"
                  [class.bg-yellow-100]="project()!.status === 'on_hold'"
                  [class.text-yellow-800]="project()!.status === 'on_hold'"
                  [class.bg-red-100]="project()!.status === 'archived'"
                  [class.text-red-800]="project()!.status === 'archived'"
                >
                  {{
                    project()!.status === 'active'
                      ? 'Actif'
                      : project()!.status === 'on_hold'
                        ? 'En attente'
                        : project()!.status === 'archived'
                          ? 'Archivé'
                          : 'Statut inconnu'
                  }}
                </h4>
              </div>
            </div>

            <div class="card">
              <h2 class="text-xl font-semibold text-gray-900 mb-2">Description</h2>
              <p class="text-gray-600 break-all">
                {{ project()!.description || 'Aucune description disponible.' }}
              </p>
            </div>
          </div>

          <!-- Statistiques du projet -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Membres</h3>
              <p class="text-3xl font-bold text-purple-600">
                {{ project()!.members?.length || 0 }}
              </p>
            </div>
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Issues & Tâches</h3>
              <span class="inline-flex items-baseline justify-between w-full">
                <p class="text-3xl font-bold text-blue-500">
                  {{ projectStats()?.issuesCount || 0 }}
                </p>

                <p class="text-3xl font-bold text-green-700">
                  {{ projectStats()?.tasksCount || 0 }}
                </p>
              </span>
              <progress #issuesTasksProgress id="issues_tasks_progress" class="w-full"></progress>
            </div>
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Progression</h3>
              <p class="text-3xl font-bold text-amber-600">{{ progression() || 0 }}%</p>
              <progress #progressionProgress id="progression" max="100" class="w-full"></progress>
            </div>
          </div>

          <!-- Actions du projet -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Gestion des issues</h3>
              <div class="flex flex-col justify-between gap-4">
                <app-new-issue [projectId]="projectId"></app-new-issue>
                <app-new-task [projectId]="projectId"></app-new-task>
                <button (click)="viewAllIssues()" class="btn btn-ghost w-full">
                  Voir toutes les issues
                </button>
              </div>
            </div>

            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Paramètres</h3>
              <div class="space-y-3">
                <p>
                  Dernière modification le :
                  <span class="text-sm font-medium text-gray-900">
                    {{ project()!.updatedAt | date: 'dd MMMM yyyy' : undefined : 'fr' }}
                  </span>
                </p>
                @if (isOwner()) {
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
  // viewChild of progress bars
  issuesTasksProgressRef = viewChild<ElementRef<HTMLProgressElement>>('issuesTasksProgress');
  progressionProgressRef = viewChild<ElementRef<HTMLProgressElement>>('progressionProgress');

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private projectService = inject(ProjectService);

  // Signals
  projectId = signal<string>('');
  project = signal<Project | null>(null);
  projectStats = signal<{
    tasksCount: number;
    closedTasksCount: number;
    issuesCount: number;
    closedIssuesCount: number;
  } | null>(null);
  loading = signal<boolean>(true);
  error = signal<string>('');
  isOwner = signal<boolean>(false);
  backRoute = signal<string>('/dashboard');
  progression = signal<number>(0);
  totalIssuesAndTasks = signal<number>(0);

  // Local state
  private deleteTimer?: number;
  private animationInProgress = false;
  private canDelete: boolean = false;

  constructor() {
    // Auto-update stats when projectStats change
    effect(() => {
      this.computeStats();
    });
  }

  /**
   * Fetch project data on init.
   * @returns Promise<void>
   */
  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id') || '';
    this.projectId.set(id);

    if (!id) {
      this.error.set('ID de projet manquant');
      this.loading.set(false);
      return;
    }

    try {
      const projectData = await this.projectService.getProjectById(id);
      this.project.set(projectData);
      this.projectStats.set(this.project()?.stats ?? null);
      this.isOwner.set(projectData?.owner?._id === this.auth.currentUser?._id);
    } catch (err: any) {
      this.error.set(err.message || 'Erreur lors du chargement du projet');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Compute issues/tasks stats and update progress bars.
   * @returns void
   */
  computeStats() {
    const stats = this.projectStats();
    const progressRef = this.issuesTasksProgressRef();
    const progressionRef = this.progressionProgressRef();
    console.log('Computing stats with:', stats);

    // Verify that both are available
    if (stats && progressRef && progressionRef) {
      const totalIssuesAndTasks = stats.issuesCount + stats.tasksCount;
      const completedCount = stats.closedIssuesCount + stats.closedTasksCount;
      const prog = Math.round((completedCount * 100) / totalIssuesAndTasks);

      // Update the DOM
      progressRef.nativeElement.value = stats.issuesCount;
      progressRef.nativeElement.max = totalIssuesAndTasks;
      progressionRef.nativeElement.value = prog;

      // Update the signals
      this.totalIssuesAndTasks.set(totalIssuesAndTasks);
      this.progression.set(prog);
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
    this.router.navigate(['/project-parameter', this.projectId(), 'edit']);
  }

  /**
   * Navigate to create a new issue.
   * @returns void
   */
  createIssue() {
    this.router.navigate(['/project', this.projectId(), 'issues', 'new']);
  }

  /**
   * Navigate to view all issues.
   * @returns void
   */
  viewAllIssues() {
    this.router.navigate(['/project', this.projectId(), 'issues']);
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
      if (this.isOwner()) {
        await this.projectService.deleteProject(this.projectId());
      } else {
        await this.projectService.removeMember(this.projectId(), this.auth.currentUser?._id || '');
      }
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.error.set(err.message || 'Erreur lors de la suppression');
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
