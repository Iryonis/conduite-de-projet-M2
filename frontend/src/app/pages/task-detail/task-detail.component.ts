import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { TaskService, Task } from '../../services/task.service';
import { IssueService, Issue } from '../../services/issue.service';
import { AuthService } from '../../services/auth.service';
import { ProjectService, Project } from '../../services/project.service';
import { GoBackComponent } from '../../components/buttons/go_back.component';
import { ConfirmDeleteComponent } from '../../components/buttons/delete.component';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [CommonModule, GoBackComponent, ConfirmDeleteComponent, RouterLink],
  template: `
    <div class="min-h-max bg-gray-50 p-8">
      <div class="max-w-5xl mx-auto">
        <!-- Loading State -->
        @if (loading()) {
          <div class="text-center py-12">
            <div
              class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"
            ></div>
            <p class="text-gray-600 mt-4">Chargement de la tâche...</p>
          </div>
        }

        <!-- Error message -->
        @if (error() && !loading()) {
          <div class="card bg-red-50 border border-red-200 p-4 mb-6">
            <p class="text-red-800">{{ error() }}</p>
            <a [routerLink]="backRoute()" class="btn btn-ghost mt-4">Retour à l'issue</a>
          </div>
        }

        <!-- Task Detail -->
        @if (!loading() && task()) {
          <!-- Header -->
          <div class="mb-8">
            <div class="flex items-start justify-between gap-4 flex-wrap">
              <app-go-back [route]="backRoute()" class="-translate-x-12 absolute"></app-go-back>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-3 mb-2 flex-wrap">
                  <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path
                      fill-rule="evenodd"
                      d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                      clip-rule="evenodd"
                    />
                  </svg>
                  <span
                    class="px-2 py-1 rounded text-xs font-semibold flex items-center gap-1"
                    [class]="getStatusBadgeClass(task()!.status)"
                  >
                    {{ getStatusLabel(task()!.status) }}
                  </span>
                  <span
                    class="px-3 py-1 rounded-full text-sm font-semibold"
                    [class]="getPriorityBadgeClass(task()!.priority)"
                  >
                    {{ getPriorityLabel(task()!.priority) }}
                  </span>
                  <span
                    >- Dernière modification le :
                    <p class="text-xs font-medium text-gray-900 inline">
                      {{ formatDate(task()!.updatedAt) }}
                    </p>
                  </span>
                </div>

                <h1 class="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 break-words">
                  {{ task()!.title }}
                </h1>

                <!-- Parent Issue -->
                @if (issue()) {
                  <a
                    [routerLink]="backRoute()"
                    class="flex items-center gap-2 text-gray-600 mb-2  hover:text-blue-600 cursor-pointer"
                  >
                    <svg
                      class="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span class="transition-colors">
                      Issue parente : #{{ issue()!.issueNumber }} - {{ issue()!.title }}
                    </span>
                  </a>
                }

                @if (project()) {
                  <button
                    class="flex items-center gap-2 text-gray-600 hover:text-blue-600 cursor-pointer"
                    (click)="backToProject()"
                  >
                    <svg
                      class="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                      />
                    </svg>
                    <span class="transition-colors"> Project parent : {{ project()!.name }} </span>
                  </button>
                }
              </div>

              <!-- Action Buttons -->
              <div class="flex flex-col gap-4 flex-wrap">
                <div class="flex flex-col md:flex-row gap-2 flex-wrap">
                  <button (click)="editTask()" class="btn btn-green flex items-center">
                    <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                    Modifier la tâche
                  </button>
                  @if (task()!.status !== 'done') {
                    <button
                      (click)="closeTask()"
                      [disabled]="actionLoading() === 'close'"
                      class="btn btn-purple"
                      [class.opacity-50]="actionLoading() === 'close'"
                    >
                      @if (actionLoading() === 'close') {
                        <div
                          class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
                        ></div>
                      } @else {
                        Fermer la tâche
                      }
                    </button>
                  } @else {
                    <button
                      (click)="reopenTask()"
                      [disabled]="actionLoading() === 'reopen'"
                      class="btn btn-purple"
                      [class.opacity-50]="actionLoading() === 'reopen'"
                    >
                      @if (actionLoading() === 'reopen') {
                        <div
                          class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
                        ></div>
                      } @else {
                        Rouvrir la tâche
                      }
                    </button>
                  }
                </div>
                <app-confirm-delete
                  buttonText="Supprimer la tâche"
                  (onConfirmed)="handleDeleteConfirmed()"
                ></app-confirm-delete>
              </div>
            </div>
          </div>

          <!-- Content -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Main Content -->
            <div class="lg:col-span-2 space-y-6">
              <!-- Description -->
              <div class="card">
                <h2 class="text-xl font-semibold text-gray-900 mb-4">Description</h2>
                @if (task()!.description) {
                  <p class="text-gray-700 whitespace-pre-wrap">{{ task()!.description }}</p>
                } @else {
                  <p class="text-gray-500 italic">Aucune description fournie</p>
                }
              </div>
            </div>

            <!-- Sidebar -->
            <div class="space-y-6">
              <!-- Assignee -->
              <div class="card">
                <h3 class="font-semibold text-gray-900 mb-3">Assignée à</h3>
                @if (task()!.assignedTo) {
                  <div class="flex items-center gap-2">
                    <div
                      class="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold"
                      [style.backgroundColor]="colorFromId(task()!.assignedTo!._id)"
                    >
                      {{ (task()!.assignedTo!.name || 'U').charAt(0).toUpperCase() }}
                    </div>
                    <div>
                      <p class="text-sm font-medium text-gray-900">
                        {{ task()!.assignedTo!.name }}
                      </p>
                      <p class="text-xs text-gray-500">{{ task()!.assignedTo!.email }}</p>
                    </div>
                  </div>
                } @else {
                  <p class="text-gray-500 text-sm">Non assignée</p>
                }
                @if (task()!.dueDate) {
                  <div>
                    <h3 class="mt-4 font-semibold text-gray-900">Échéance :</h3>
                    <p
                      class="text-sm font-medium"
                      [class.text-red-600]="isOverdue(task()!.dueDate!)"
                      [class.text-gray-900]="!isOverdue(task()!.dueDate!)"
                    >
                      {{ formatDate(task()!.dueDate) }}
                      @if (isOverdue(task()!.dueDate!)) {
                        <span class="text-xs">(En retard)</span>
                      }
                    </p>
                  </div>
                }
              </div>

              <!-- Creator -->
              <div class="card">
                <h3 class="font-semibold text-gray-900 mb-3">Créée par</h3>
                @if (task()!.createdBy) {
                  <div class="flex items-center gap-2">
                    <div
                      class="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold"
                      [style.backgroundColor]="colorFromId(task()!.createdBy!._id)"
                    >
                      {{ (task()!.createdBy!.name || 'U').charAt(0).toUpperCase() }}
                    </div>
                    <div>
                      <p class="text-sm font-medium text-gray-900">
                        {{ task()!.createdBy!.name }}
                      </p>
                      <p class="text-xs text-gray-500">{{ task()!.createdBy!.email }}</p>
                    </div>
                  </div>
                  <p class="mt-2 text-sm font-medium text-gray-900">
                    Le {{ formatDate(issue()!.createdAt) }}
                  </p>
                } @else {
                  <p class="text-gray-500 text-sm">Inconnu</p>
                }
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class TaskDetailComponent implements OnInit {
  private taskService = inject(TaskService);
  private issueService = inject(IssueService);
  private projectService = inject(ProjectService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // Route parameter signals
  projectId = signal<string>('');
  issueId = signal<string>('');
  taskId = signal<string>('');
  task = signal<Task | null>(null);
  issue = signal<Issue | null>(null);
  project = signal<Project | null>(null);
  currentUserId = signal<string>('');
  backRoute = signal<string>('');

  // State signals
  loading = signal<boolean>(false);
  error = signal<string>('');
  actionLoading = signal<string>('');

  private loadingTimeout: any;
  private readonly LOADING_DELAY = 300;

  /**
   * Initialize the component.
   * It sets up route parameters and loads the necessary data.
   */
  async ngOnInit() {
    const user = this.authService.currentUser;
    if (user?._id || user?.id) {
      this.currentUserId.set(user._id || user.id || '');
    }

    this.route.params.subscribe(async (params) => {
      const projectId = params['projectId'];
      const issueId = params['issueId'];
      const taskId = params['taskId'];

      if (projectId && issueId && taskId) {
        this.projectId.set(projectId);
        this.issueId.set(issueId);
        this.taskId.set(taskId);
        this.backRoute.set('/project/' + projectId + '/issues/' + issueId);
        await this.loadProject();
        await this.loadIssue();
        await this.loadTask();
      }
    });
  }

  /**
   * Load the project details.
   * It shows a loading spinner if the action takes longer than a predefined delay.
   */
  async loadProject() {
    try {
      const project = await this.projectService.getProjectById(this.projectId());
      this.project.set(project);
    } catch (err: any) {
      this.error.set(err.message);
    }
  }

  /**
   * Load the issue details.
   * It shows a loading spinner if the action takes longer than a predefined delay.
   */
  async loadIssue() {
    try {
      const issue = await this.issueService.getIssueById(this.issueId());
      this.issue.set(issue);
    } catch (err: any) {
      this.error.set(err.message);
    }
  }

  /**
   * Load the task details.
   * It shows a loading spinner if the action takes longer than a predefined delay.
   */
  async loadTask() {
    this.loadingTimeout = setTimeout(() => {
      this.loading.set(true);
    }, this.LOADING_DELAY);

    this.error.set('');

    try {
      const task = await this.taskService.getTaskById(this.taskId());
      this.task.set(task);
    } catch (err: any) {
      this.error.set(err.message);
    } finally {
      clearTimeout(this.loadingTimeout);
      this.loading.set(false);
    }
  }

  /**
   * Close the task.
   * It shows a loading spinner if the action takes longer than a predefined delay.
   */
  async closeTask() {
    this.loadingTimeout = setTimeout(() => {
      this.actionLoading.set('close');
    }, this.LOADING_DELAY);

    try {
      await this.taskService.closeTask(this.taskId());
      clearTimeout(this.loadingTimeout);
      await this.loadTask();
    } catch (err: any) {
      clearTimeout(this.loadingTimeout);
      this.error.set(err.message);
    } finally {
      this.actionLoading.set('');
    }
  }

  /**
   * Reopen a closed task.
   * It shows a loading spinner if the action takes longer than a predefined delay.
   */
  async reopenTask() {
    this.loadingTimeout = setTimeout(() => {
      this.actionLoading.set('reopen');
    }, this.LOADING_DELAY);

    try {
      await this.taskService.reopenTask(this.taskId());
      clearTimeout(this.loadingTimeout);
      await this.loadTask();
    } catch (err: any) {
      clearTimeout(this.loadingTimeout);
      this.error.set(err.message);
    } finally {
      this.actionLoading.set('');
    }
  }

  /**
   * Handle the confirmed deletion of the task (from the delete button component).
   * It deletes the task and navigates back to the issue/task list.
   */
  async handleDeleteConfirmed() {
    try {
      await this.taskService.deleteTask(this.taskId());
      this.router.navigate(['/project', this.projectId(), 'issues', this.issueId()]);
    } catch (err: any) {
      this.error.set(err.message);
    }
  }

  // Navigation helpers
  editTask() {
    this.router.navigate([
      '/project',
      this.projectId(),
      'issues',
      this.issueId(),
      'tasks',
      this.taskId(),
      'edit',
    ]);
  }

  backToProject() {
    this.router.navigate(['/project', this.projectId()]);
  }

  /**
   * Format a date string into a human-readable French date.
   * @param status - The status string to get the label for.
   * @returns The label corresponding to the status.
   */
  getStatusBadgeClass(status: string): string {
    const statusClasses: Record<string, string> = {
      todo: 'todo_status',
      in_progress: 'in_progress_status',
      done: 'done_status',
    };
    return statusClasses[status] || statusClasses['todo'];
  }

  /**
   * Format a date string into a human-readable French date.
   * @param status - The status string to get the label for.
   * @returns The label corresponding to the status.
   */
  getStatusLabel(status: string): string {
    const statusLabels: Record<string, string> = {
      todo: 'Ouvert',
      in_progress: 'En cours',
      done: 'Fermé',
    };
    return statusLabels[status] || status;
  }

  /**
   * Format a date string into a human-readable French date.
   * @param date - The date string to format.
   * @returns The formatted date string or 'N/A' if the date is undefined.
   */
  getPriorityBadgeClass(priority: string): string {
    const priorityClasses: Record<string, string> = {
      low: 'low_priority',
      medium: 'medium_priority',
      high: 'high_priority',
      critical: 'critical_priority',
    };
    return priorityClasses[priority] || priorityClasses['medium'];
  }

  /**
   * Format a date string into a human-readable French date.
   * @param date - The date string to format.
   * @returns The formatted date string or 'N/A' if the date is undefined.
   */
  getPriorityLabel(priority: string): string {
    const priorityLabels: Record<string, string> = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      critical: 'Critique',
    };
    return priorityLabels[priority] || priority;
  }

  /**
   * A function to generate a consistent color based on a given id.
   * @param id - The id of the person
   * @returns the color in hsl format
   */
  colorFromId(id?: string): string {
    if (!id) return '#9CA3AF'; // gray-400 fallback

    // djb2 hash
    let hash = 5381;
    for (let i = 0; i < id.length; i++) {
      hash = (hash * 33) ^ id.charCodeAt(i);
    }
    const hue = Math.abs(hash) % 360;
    const saturation = 62;
    const lightness = 48;

    // CSS formatting
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }

  /**
   * Format a date string into a human-readable French date.
   * @param date - The date string to format.
   * @returns The formatted date string or 'N/A' if the date is undefined.
   */
  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  /**
   * Check if the given due date is overdue compared to the current date.
   * @param dueDate - The due date string to check.
   * @returns True if the due date is in the past, false otherwise.
   */
  isOverdue(dueDate: string): boolean {
    return new Date(dueDate) < new Date();
  }

  /**
   * Cleanup on component destroy.
   * Clears any pending loading timeouts to prevent memory leaks.
   */
  ngOnDestroy() {
    if (this.loadingTimeout) {
      clearTimeout(this.loadingTimeout);
    }
  }
}
