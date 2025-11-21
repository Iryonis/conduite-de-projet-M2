import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { IssueService, Issue } from '../../services/issue.service';
import { ProjectService, Project } from '../../services/project.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-issue-detail',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-50 p-8">
      <div class="max-w-5xl mx-auto">
        <!-- Loading State -->
        @if (loading()) {
          <div class="text-center py-12">
            <div
              class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"
            ></div>
            <p class="text-gray-600 mt-4">Chargement de l'issue...</p>
          </div>
        }

        <!-- Error message -->
        @if (error() && !loading()) {
          <div class="card bg-red-50 border border-red-200 p-4 mb-6">
            <p class="text-red-800">{{ error() }}</p>
            <button (click)="backToList()" class="btn btn-ghost mt-4">Retour à la liste</button>
          </div>
        }

        <!-- Issue Detail -->
        @if (!loading() && issue()) {
          <!-- Header -->
          <div class="mb-8">
            <button (click)="backToList()" class="btn btn-ghost mb-4 flex items-center gap-2">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Retour aux issues
            </button>

            <div class="flex items-start justify-between gap-4 flex-wrap">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-3 mb-2 flex-wrap">
                  <span class="text-gray-500 font-mono text-lg">#{{ issue()!.issueNumber }}</span>
                  <span
                    class="px-3 py-1 rounded-full text-sm font-semibold"
                    [class]="getStatusBadgeClass(issue()!.status)"
                  >
                    {{ getStatusLabel(issue()!.status) }}
                  </span>
                  <span
                    class="px-3 py-1 rounded-full text-sm font-semibold"
                    [class]="getPriorityBadgeClass(issue()!.priority)"
                  >
                    {{ getPriorityLabel(issue()!.priority) }}
                  </span>
                </div>

                <h1 class="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 break-words">
                  {{ issue()!.title }}
                </h1>

                @if (project()) {
                  <div class="flex items-center gap-2 text-gray-600">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                      />
                    </svg>
                    <button (click)="backToProject()" class="hover:text-blue-600 transition-colors">
                      {{ project()!.name }}
                    </button>
                  </div>
                }
              </div>

              <!-- Action Buttons -->
              @if (canEdit()) {
                <div class="flex gap-2 flex-wrap">
                  <button (click)="editIssue()" class="btn btn-primary flex items-center">
                    <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                    Modifier
                  </button>

                  @if (issue()!.status !== 'closed') {
                    <button
                      (click)="closeIssue()"
                      [disabled]="actionLoading() === 'close'"
                      class="btn btn-danger"
                      [class.opacity-50]="actionLoading() === 'close'"
                    >
                      @if (actionLoading() === 'close') {
                        <div
                          class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
                        ></div>
                      } @else {
                        Fermer
                      }
                    </button>
                  } @else {
                    <button
                      (click)="reopenIssue()"
                      [disabled]="actionLoading() === 'reopen'"
                      class="btn btn-primary"
                      [class.opacity-50]="actionLoading() === 'reopen'"
                    >
                      @if (actionLoading() === 'reopen') {
                        <div
                          class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
                        ></div>
                      } @else {
                        Rouvrir
                      }
                    </button>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Content -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Main Content -->
            <div class="lg:col-span-2 space-y-6">
              <!-- Description -->
              <div class="card">
                <h2 class="text-xl font-semibold text-gray-900 mb-4">Description</h2>
                @if (issue()!.description) {
                  <p class="text-gray-700 whitespace-pre-wrap">{{ issue()!.description }}</p>
                } @else {
                  <p class="text-gray-500 italic">Aucune description fournie</p>
                }
              </div>

              <!-- Labels -->
              @if (issue()!.labels && issue()!.labels!.length > 0) {
                <div class="card">
                  <h2 class="text-xl font-semibold text-gray-900 mb-4">Labels</h2>
                  <div class="flex flex-wrap gap-2">
                    @for (label of issue()!.labels; track $index) {
                      <span class="px-3 py-1 bg-gray-200 text-gray-800 rounded-full text-sm">{{
                        label
                      }}</span>
                    }
                  </div>
                </div>
              }

              <!-- Activity / Comments Section (placeholder) -->
              <div class="card">
                <h2 class="text-xl font-semibold text-gray-900 mb-4">Activité</h2>
                <p class="text-gray-500 italic">Aucune activité pour le moment</p>
              </div>
            </div>

            <!-- Sidebar -->
            <div class="space-y-6">
              <!-- Assignee -->
              <div class="card">
                <h3 class="font-semibold text-gray-900 mb-3">Assigné à</h3>
                @if (issue()!.assignedTo) {
                  <div class="flex items-center gap-2">
                    <div
                      class="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold"
                    >
                      {{ issue()!.assignedTo!.name?.charAt(0)?.toUpperCase() }}
                    </div>
                    <div>
                      <p class="text-sm font-medium text-gray-900">
                        {{ issue()!.assignedTo!.name }}
                      </p>
                      <p class="text-xs text-gray-500">{{ issue()!.assignedTo!.email }}</p>
                    </div>
                  </div>
                } @else {
                  <p class="text-gray-500 text-sm">Non assigné</p>
                }
              </div>

              <!-- Creator -->
              <div class="card">
                <h3 class="font-semibold text-gray-900 mb-3">Créé par</h3>
                @if (issue()!.createdBy) {
                  <div class="flex items-center gap-2">
                    <div
                      class="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-white font-semibold"
                    >
                      {{ issue()!.createdBy!.name?.charAt(0)?.toUpperCase() }}
                    </div>
                    <div>
                      <p class="text-sm font-medium text-gray-900">
                        {{ issue()!.createdBy!.name }}
                      </p>
                      <p class="text-xs text-gray-500">{{ issue()!.createdBy!.email }}</p>
                    </div>
                  </div>
                } @else {
                  <p class="text-gray-500 text-sm">Inconnu</p>
                }
              </div>

              <!-- Dates -->
              <div class="card">
                <h3 class="font-semibold text-gray-900 mb-3">Dates</h3>
                <div class="space-y-3 text-sm">
                  <div>
                    <span class="text-gray-500 block">Créée le:</span>
                    <p class="font-medium text-gray-900">{{ formatDate(issue()!.createdAt) }}</p>
                  </div>
                  <div>
                    <span class="text-gray-500 block">Modifiée le:</span>
                    <p class="font-medium text-gray-900">{{ formatDate(issue()!.updatedAt) }}</p>
                  </div>
                  @if (issue()!.closedAt) {
                    <div>
                      <span class="text-gray-500 block">Fermée le:</span>
                      <p class="font-medium text-gray-900">{{ formatDate(issue()!.closedAt) }}</p>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class IssueDetailComponent implements OnInit {
  private issueService = inject(IssueService);
  private projectService = inject(ProjectService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  projectId = signal<string>('');
  issueId = signal<string>('');
  issue = signal<Issue | null>(null);
  project = signal<Project | null>(null);
  currentUserId = signal<string>('');

  loading = signal<boolean>(false);
  error = signal<string>('');
  actionLoading = signal<string>(''); // Track which action is loading

  private loadingTimeout: any;
  private readonly LOADING_DELAY = 300;

  async ngOnInit() {
    // Get current user
    const user = this.authService.currentUser;
    if (user?._id || user?.id) {
      this.currentUserId.set(user._id || user.id || '');
    }

    this.route.params.subscribe(async (params) => {
      const projectId = params['projectId'];
      const issueId = params['issueId'];

      if (projectId && issueId) {
        this.projectId.set(projectId);
        this.issueId.set(issueId);
        await this.loadProject();
        await this.loadIssue();
      }
    });
  }

  async loadProject() {
    try {
      const project = await this.projectService.getProjectById(this.projectId());
      this.project.set(project);
    } catch (err: any) {
      this.error.set(err.message);
    }
  }

  async loadIssue() {
    this.error.set('');

    // Commence le délai avant d'afficher le loading
    this.loadingTimeout = setTimeout(() => {
      this.loading.set(true);
    }, this.LOADING_DELAY);

    try {
      const issue = await this.issueService.getIssueById(this.issueId());
      this.issue.set(issue);
    } catch (err: any) {
      this.error.set(err.message);
    } finally {
      // Annule le timeout si le loading n'a pas encore été affiché
      clearTimeout(this.loadingTimeout);
      this.loading.set(false);
    }
  }

  async closeIssue() {
    this.loadingTimeout = setTimeout(() => {
      this.actionLoading.set('close');
    }, this.LOADING_DELAY);

    try {
      await this.issueService.closeIssue(this.issueId());
      clearTimeout(this.loadingTimeout);
      await this.loadIssue();
    } catch (err: any) {
      clearTimeout(this.loadingTimeout);
      this.error.set(err.message);
    } finally {
      this.actionLoading.set('');
    }
  }

  async reopenIssue() {
    this.loadingTimeout = setTimeout(() => {
      this.actionLoading.set('reopen');
    }, this.LOADING_DELAY);

    try {
      await this.issueService.reopenIssue(this.issueId());
      clearTimeout(this.loadingTimeout);
      await this.loadIssue();
    } catch (err: any) {
      clearTimeout(this.loadingTimeout);
      this.error.set(err.message);
    } finally {
      this.actionLoading.set('');
    }
  }

  editIssue() {
    this.router.navigate(['/project', this.projectId(), 'issues', this.issueId(), 'edit']);
  }

  backToList() {
    this.router.navigate(['/project', this.projectId(), 'issues']);
  }

  backToProject() {
    this.router.navigate(['/project', this.projectId()]);
  }

  canEdit(): boolean {
    const project = this.project();
    const issue = this.issue();
    if (!project || !issue) return false;

    const userId = this.currentUserId();
    const isOwner = (project.owner as any)?._id === userId || (project.owner as any)?.id === userId;
    const isCreator = issue.createdBy?._id === userId;
    const isMember = project.members?.some(
      (m: any) => m.user?._id === userId || m.user?.id === userId,
    );

    return isOwner || isCreator || !!isMember;
  }

  getStatusBadgeClass(status: string): string {
    const statusClasses: Record<string, string> = {
      open: 'bg-blue-100 text-blue-800 border border-blue-200',
      in_progress: 'bg-purple-100 text-purple-800 border border-purple-200',
      resolved: 'bg-green-100 text-green-800 border border-green-200',
      closed: 'bg-gray-100 text-gray-800 border border-gray-200',
      wont_fix: 'bg-red-100 text-red-800 border border-red-200',
    };
    return statusClasses[status] || statusClasses['open'];
  }

  getStatusLabel(status: string): string {
    const statusLabels: Record<string, string> = {
      open: 'Ouvert',
      in_progress: 'En cours',
      resolved: 'Résolu',
      closed: 'Fermé',
      wont_fix: 'Ne sera pas corrigé',
    };
    return statusLabels[status] || status;
  }

  getPriorityBadgeClass(priority: string): string {
    const priorityClasses: Record<string, string> = {
      low: 'bg-green-100 text-green-800 border border-green-200',
      medium: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
      high: 'bg-orange-100 text-orange-800 border border-orange-200',
      critical: 'bg-red-100 text-red-800 border border-red-200',
    };
    return priorityClasses[priority] || priorityClasses['medium'];
  }

  getPriorityLabel(priority: string): string {
    const priorityLabels: Record<string, string> = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      critical: 'Critique',
    };
    return priorityLabels[priority] || priority;
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Cleans up any pending timeouts when the component is destroyed.
   */
  ngOnDestroy() {
    if (this.loadingTimeout) {
      clearTimeout(this.loadingTimeout);
    }
  }
}
