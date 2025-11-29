import { Component, inject, OnInit, signal, ElementRef, viewChild, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService, Project } from '../../services/project.service';
import { TestService } from '../../services/test.service';
import { CommonModule } from '@angular/common';
import { NewIssueComponent } from '../../components/buttons/new_issue.component';
import { NewTaskComponent } from '../../components/buttons/new_task.component';
import { GoBackComponent } from '../../components/buttons/go_back.component';
import { ConfirmDeleteComponent } from '../../components/buttons/delete.component';

@Component({
  standalone: true,
  selector: 'app-project-dashboard',
  imports: [
    CommonModule,
    NewIssueComponent,
    NewTaskComponent,
    GoBackComponent,
    ConfirmDeleteComponent,
  ],
  template: `
    <div class="min-h-max bg-gray-50">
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
              <app-go-back [route]="backRoute()"></app-go-back>
              <h1 class="text-3xl sm:text-4xl font-bold text-gray-900 break-all">
                {{ project()!.name }}
              </h1>
              <div class="ml-auto flex flex-col items-center gap-2">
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
                <!-- +1 pour le propriétaire -->
                {{ (project()!.members?.length || 0) + 1 }}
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
            <div>
              <div class="card">
                <h3 class="text-lg font-semibold text-gray-900 mb-4">Gestion des issues</h3>
                <div class="flex flex-col justify-between gap-4">
                  <app-new-issue [projectId]="projectId()"></app-new-issue>
                  <app-new-task
                    [projectId]="projectId()"
                    [disabled]="thereIsNoIssue()"
                  ></app-new-task>
                  <button (click)="viewAllIssues()" class="btn btn-ghost w-full">
                    Voir toutes les issues
                  </button>
                </div>
              </div>
            </div>

            <div>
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
                    <button class="btn btn-ghost w-full" (click)="modifyProject()">
                      Modifier le projet
                    </button>
                    <app-confirm-delete
                      buttonText="Supprimer le projet"
                      (onConfirmed)="handleDeleteConfirmed()"
                    ></app-confirm-delete>
                  } @else {
                    <app-confirm-delete
                      buttonText="Quitter le projet"
                      (onConfirmed)="handleDeleteConfirmed()"
                    ></app-confirm-delete>
                  }
                </div>
              </div>
            </div>

            <div>
              <div class="card">
                <h3 class="text-lg font-semibold text-gray-900 mb-4">
                  Tests, documentation et releases
                </h3>
                <div class="space-y-3">
                  <div
                    class="mb-2 rounded-lg cursor-pointer"
                    (click)="updateTest()"
                    [class.hover:bg-green-100]="!testChecked()"
                    [class.hover:bg-red-100]="testChecked()"
                  >
                    @if (testLoadingDelayed()) {
                      <div class="inline-flex items-center gap-2 m-2">
                        <div
                          class="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"
                        ></div>
                        <span class="text-sm text-gray-600">Mise à jour du statut...</span>
                      </div>
                    } @else {
                      <input
                        type="checkbox"
                        class="m-2 cursor-pointer"
                        [checked]="testChecked()"
                        [disabled]="testLoading()"
                      />
                      <label class="select-none cursor-pointer"> Tous les tests sont passés </label>
                    }
                  </div>
                  <button class="btn btn-ghost w-full">Voir les releases</button>

                  <button
                    class="btn btn-ghost w-full"
                    (click)="displayDocumentation.set(!displayDocumentation())"
                  >
                    Voir la documentation
                  </button>
                  <div
                    [class.hidden]="!displayDocumentation()"
                    class="border border-gray-200 p-2 rounded-lg mt-2"
                  >
                    <label class="label" for="documentation">Documentation</label>
                    <div class="flex flex-row items-center justify-between gap-3">
                      <span
                        class="text-sm font-semibold text-slate-700 inline-flex items-center gap-2"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke-width="1.5"
                          stroke="currentColor"
                          aria-hidden="true"
                          class="size-4 text-black"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                          />
                        </svg>

                        Utilisateur</span
                      >
                      @if (
                        project()!.documentation?.user &&
                        (project()!.documentation?.user)![0] !== ''
                      ) {
                        <a
                          class="text-sm underline text-blue-600 hover:text-blue-800 visited:text-purple-600 break-all"
                          href="{{ project()!.documentation?.user || '' }}"
                          target="_blank"
                        >
                          Cliquez ici
                        </a>
                      } @else {
                        <span class="text-sm"> Pas de documentation </span>
                      }
                    </div>
                    <div class="flex flex-row items-center justify-between gap-3">
                      <span
                        class="text-sm font-semibold text-slate-700 inline-flex items-center gap-2"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke-width="1.5"
                          stroke="currentColor"
                          aria-hidden="true"
                          class="size-4 text-black"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                          />
                        </svg>
                        Administrateur</span
                      >
                      @if (
                        project()!.documentation?.admin &&
                        (project()!.documentation?.admin)![0] !== ''
                      ) {
                        <a
                          class="text-sm underline text-blue-600 hover:text-blue-800 visited:text-purple-600 break-all"
                          href="{{ project()!.documentation?.admin || '' }}"
                          target="_blank"
                        >
                          Cliquez ici
                        </a>
                      } @else {
                        <span class="text-sm"> Pas de documentation </span>
                      }
                    </div>
                    <div class="flex flex-row items-center justify-between gap-3">
                      <span
                        class="text-sm font-semibold text-slate-700 inline-flex items-center gap-2"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke-width="1.5"
                          stroke="currentColor"
                          aria-hidden="true"
                          class="size-4 text-black"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                          />
                        </svg>
                        Développeur</span
                      >
                      @if (
                        project()!.documentation?.dev && (project()!.documentation?.dev)![0] !== ''
                      ) {
                        <a
                          class="text-sm underline text-blue-600 hover:text-blue-800 visited:text-purple-600 break-all"
                          href="{{ project()!.documentation?.dev || '' }}"
                          target="_blank"
                        >
                          Cliquez ici
                        </a>
                      } @else {
                        <span class="text-sm"> Pas de documentation </span>
                      }
                    </div>
                  </div>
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
  private testService = inject(TestService);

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
  thereIsNoIssue = signal<boolean>(true);
  displayDocumentation = signal<boolean>(false);

  // Signals for test checkbox
  testChecked = signal<boolean>(false);
  testLoading = signal<boolean>(false);
  testLoadingDelayed = signal<boolean>(false);
  private loadingTimer?: number;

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
      this.testChecked.set(projectData.test || false);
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

    // Verify that both are available
    if (stats && progressRef && progressionRef) {
      const totalIssuesAndTasks = stats.issuesCount + stats.tasksCount;
      const completedCount = stats.closedIssuesCount + stats.closedTasksCount;
      const prog = Math.round((completedCount * 100) / totalIssuesAndTasks);

      // Update the DOM
      progressRef.nativeElement.value = stats.issuesCount;
      progressRef.nativeElement.max = totalIssuesAndTasks;
      progressionRef.nativeElement.value = prog || 0;

      // Update the signals
      this.progression.set(prog);
      this.thereIsNoIssue.set(stats.issuesCount === 0);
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
   * Handle delete confirmation from child component.
   * @returns Promise<void>
   */
  async handleDeleteConfirmed() {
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
   * Update test status based on checkbox.
   * @returns Promise<void>
   */
  async updateTest() {
    try {
      // Disable the button BEFORE changing the state
      this.testLoading.set(true);

      // Start timer to show delayed loading indicator
      this.loadingTimer = window.setTimeout(() => {
        this.testLoadingDelayed.set(true);
      }, 300);

      const newValue = !this.testChecked();
      await this.testService.updateTestStatus(this.projectId(), newValue);

      this.testChecked.set(newValue);
    } catch (err: any) {
      this.error.set(err.message || 'Erreur lors de la mise à jour du statut des tests');
    } finally {
      // Enable the button again
      this.testLoading.set(false);
      this.testLoadingDelayed.set(false);

      // Clean up the timer
      if (this.loadingTimer) {
        clearTimeout(this.loadingTimer);
        this.loadingTimer = undefined;
      }
    }
  }

  /**
   * Clean up timers when the component is destroyed
   */
  ngOnDestroy() {
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }
  }
}
