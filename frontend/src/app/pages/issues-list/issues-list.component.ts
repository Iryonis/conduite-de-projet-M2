import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IssueService, Issue } from '../../services/issue.service';
import { ProjectService, Project } from '../../services/project.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-issues-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `<div class="min-h-screen p-8">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-8">
        <div class="flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <button
                class="p-2 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                (click)="backToProject()"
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
              <h1 class="text-4xl font-bold mb-2">Issues</h1>
            </div>
            @if (project()) {
              <p class="text-gray-400 translate-x-10">{{ project()!.name }}</p>
            }
          </div>
          <button (click)="createIssue()" class="btn btn-primary group">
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
        </div>
      </div>

      <!-- Error message -->
      @if (error()) {
        <div class="card bg-red-500/10 border border-red-500/30 p-4 mb-6">
          <p class="text-red-400">{{ error() }}</p>
        </div>
      }

      <!-- Filters and Search -->
      <div class="card p-6 mb-6">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <!-- Search -->
          <div class="md:col-span-4">
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (ngModelChange)="onSearchChange()"
              placeholder="Rechercher par titre, description, numéro ou label..."
              class="input w-full"
            />
          </div>

          <!-- Status Filter -->
          <div>
            <label class="label">Statut</label>
            <select
              [(ngModel)]="selectedStatus"
              (ngModelChange)="onFilterChange()"
              class="input w-full"
            >
              @for (option of statusOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </div>

          <!-- Priority Filter -->
          <div>
            <label class="label">Priorité</label>
            <select
              [(ngModel)]="selectedPriority"
              (ngModelChange)="onFilterChange()"
              class="input w-full"
            >
              @for (option of priorityOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </div>

          <!-- Assignee Filter -->
          <div>
            <label class="label">Assigné à</label>
            <select
              [(ngModel)]="selectedAssignee"
              (ngModelChange)="onFilterChange()"
              class="input w-full"
            >
              <option value="">Tous les utilisateurs</option>
              @for (user of allUsers(); track user._id || user.id) {
                <option [value]="user._id || user.id">{{ user.name }}</option>
              }
            </select>
          </div>

          <!-- Reset Filters -->
          <div class="flex items-end">
            <button
              (click)="
                selectedStatus.set('');
                selectedPriority.set('');
                selectedAssignee.set('');
                onFilterChange()
              "
              class="btn btn-ghost border-4 border-red-200 w-full"
            >
              Réinitialiser
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      @if (loading()) {
        <div class="text-center py-12">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p class="text-gray-400 mt-4">Chargement des issues...</p>
        </div>
      }

      <!-- Empty State -->
      @if (!loading() && filteredIssues().length === 0) {
        <div class="text-center py-12">
          <svg
            class="w-16 h-16 mx-auto mb-4 text-gray-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p class="text-gray-400 text-lg">Aucune issue trouvée</p>
          <button (click)="createIssue()" class="btn btn-primary mt-4">
            Créer la première issue
          </button>
        </div>
      }

      <!-- Issues List -->
      @if (!loading() && filteredIssues().length > 0) {
        <div class="space-y-4">
          @for (issue of filteredIssues(); track issue._id || issue.id) {
            <div
              (click)="viewIssue(issue._id || issue.id!)"
              class="card p-6 hover:border-blue-500/50 transition-all cursor-pointer group"
            >
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <div class="flex items-center gap-3 mb-2">
                    <span class="text-gray-500 font-mono text-sm">#{{ issue.issueNumber }}</span>
                    <span
                      class="px-2 py-1 rounded text-xs font-semibold"
                      [class]="getStatusBadgeClass(issue.status)"
                    >
                      {{ getStatusLabel(issue.status) }}
                    </span>
                    <span
                      class="px-2 py-1 rounded text-xs font-semibold"
                      [class]="getPriorityBadgeClass(issue.priority)"
                    >
                      {{ getPriorityLabel(issue.priority) }}
                    </span>
                  </div>

                  <h3
                    class="text-xl font-semibold mb-2 group-hover:text-blue-400 transition-colors break-all"
                  >
                    {{ issue.title }}
                  </h3>

                  @if (issue.description) {
                    <p class="text-gray-400 mb-3 line-clamp-2">{{ issue.description }}</p>
                  }

                  <div class="flex flex-wrap gap-4 text-sm text-gray-500">
                    @if (issue.assignedTo) {
                      <div class="flex items-center gap-1">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            aria-hidden="true"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        <span>{{ issue.assignedTo.name }}</span>
                      </div>
                    }

                    @if (issue.createdBy) {
                      <div class="flex items-center gap-1">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            aria-hidden="true"
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <span
                          >Créée par {{ issue.createdBy.name }} le
                          {{ formatDate(issue.createdAt) }}</span
                        >
                      </div>
                    }

                    @if (issue.labels && issue.labels.length > 0) {
                      <div class="flex items-center gap-2">
                        @for (label of issue.labels; track $index) {
                          <span
                            class="px-2 py-0.5 bg-gray-300 text-gray-800 border border-gray-800 rounded text-xs"
                            >{{ label }}</span
                          >
                        }
                      </div>
                    }
                  </div>
                </div>

                <svg
                  class="w-5 h-5 text-gray-600 group-hover:text-blue-400 transition-colors flex-shrink-0 ml-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </div>
          }
        </div>

        <!-- Stats -->
        <div class="mt-6 text-center text-gray-500">
          <p>
            {{ filteredIssues().length }} issue(s) affichée(s) sur {{ issues().length }} au total
          </p>
        </div>
      }
    </div>
  </div> `,
})
export class IssuesListComponent implements OnInit {
  private issueService = inject(IssueService);
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  projectId = signal<string>('');
  project = signal<Project | null>(null);
  issues = signal<Issue[]>([]);
  filteredIssues = signal<Issue[]>([]);
  allUsers = signal<any[]>([]);

  loading = signal<boolean>(false);
  error = signal<string>('');
  searchQuery = signal<string>('');

  // Filters
  selectedStatus = signal<string>('');
  selectedPriority = signal<string>('');
  selectedAssignee = signal<string>('');

  // Options for filters
  statusOptions = [
    { value: '', label: 'Tous les statuts' },
    { value: 'open', label: 'Ouvert' },
    { value: 'in_progress', label: 'En cours' },
    { value: 'closed', label: 'Fermé' },
  ];

  // Options for filters
  priorityOptions = [
    { value: '', label: 'Toutes les priorités' },
    { value: 'low', label: 'Basse' },
    { value: 'medium', label: 'Moyenne' },
    { value: 'high', label: 'Haute' },
    { value: 'critical', label: 'Critique' },
  ];

  /**
   * Initializes the component by loading the project and its issues based on route parameters.
   * @returns A promise that resolves when initialization is complete.
   */
  async ngOnInit() {
    this.route.params.subscribe(async (params) => {
      const id = params['projectId'];
      if (id) {
        this.projectId.set(id);
        await this.loadProject();
        await this.loadIssues();
        await this.loadUsers();
      }
    });
  }

  /**
   * Loads the project details based on the current project ID.
   * @returns A promise that resolves when the project is loaded.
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
   * Loads the issues for the current project applying selected filters.
   * @returns A promise that resolves when the issues are loaded.
   */
  async loadIssues() {
    this.loading.set(true);
    this.error.set('');

    try {
      const filters = {
        status: this.selectedStatus() || undefined,
        priority: this.selectedPriority() || undefined,
        assignedTo: this.selectedAssignee() || undefined,
        date: 'date',
        order: 'desc',
      };

      const issues = await this.issueService.getIssuesByProject(this.projectId(), filters);
      this.issues.set(issues);
      this.applySearchFilter();
    } catch (err: any) {
      this.error.set(err.message);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Loads all users for the assignee filter.
   * @returns A promise that resolves when users are loaded.
   */
  async loadUsers() {
    try {
      const users = await this.userService.getAllUsers();
      this.allUsers.set(users);
    } catch (err: any) {
      console.error('Erreur lors du chargement des utilisateurs:', err);
    }
  }

  /**
   * Applies the search filter to the list of issues.
   */
  applySearchFilter() {
    const query = this.searchQuery().toLowerCase();

    let filtered = this.issues();

    // Apply search filter
    if (query) {
      filtered = filtered.filter((issue) => {
        return (
          issue.title.toLowerCase().includes(query) ||
          issue.description?.toLowerCase().includes(query) ||
          issue.issueNumber.toString().includes(query) ||
          issue.labels?.some((label) => label.toLowerCase().includes(query))
        );
      });
    }

    // Filter to keep closed issues at the end
    filtered.sort((a, b) => {
      const aIsClosed = a.status === 'closed';
      const bIsClosed = b.status === 'closed';

      if (aIsClosed && !bIsClosed) return 1;
      if (!aIsClosed && bIsClosed) return -1;
      return 0;
    });

    this.filteredIssues.set(filtered);
  }

  // Event handlers
  onSearchChange() {
    this.applySearchFilter();
  }

  onFilterChange() {
    this.loadIssues();
  }

  // Navigation methods
  createIssue() {
    this.router.navigate(['/project', this.projectId(), 'issues', 'new']);
  }

  viewIssue(issueId: string) {
    this.router.navigate(['/project', this.projectId(), 'issues', issueId]);
  }

  backToProject() {
    this.router.navigate(['/project', this.projectId()]);
  }

  /**
   * Fetches the CSS class for the status badge based on the issue status.
   * @param status The status of the issue.
   * @returns The CSS class string for the status badge.
   */
  getStatusBadgeClass(status: string): string {
    const statusClasses: Record<string, string> = {
      open: 'bg-blue-500/20 text-blue-800 border border-blue-800',
      in_progress: 'bg-purple-500/20 text-purple-800 border border-purple-800',
      closed: 'bg-gray-500/20 text-gray-800 border border-gray-800',
    };
    return statusClasses[status] || statusClasses['open'];
  }

  /**
   * Fetches the label for the status badge based on the issue status.
   * @param status The status of the issue.
   * @returns The label string for the status badge.
   */
  getStatusLabel(status: string): string {
    const statusLabels: Record<string, string> = {
      open: 'Ouvert',
      in_progress: 'En cours',
      closed: 'Fermé',
    };
    return statusLabels[status] || status;
  }

  /**
   * Fetches the CSS class for the priority badge based on the issue priority.
   * @param priority The priority of the issue.
   * @returns The CSS class string for the priority badge.
   */
  getPriorityBadgeClass(priority: string): string {
    const priorityClasses: Record<string, string> = {
      low: 'bg-green-500/20 text-green-800 border border-green-800',
      medium: 'bg-yellow-500/20 text-yellow-800 border border-yellow-800',
      high: 'bg-orange-500/20 text-orange-800 border border-orange-800',
      critical: 'bg-red-500/20 text-red-800 border border-red-800',
    };
    return priorityClasses[priority] || priorityClasses['medium'];
  }

  /**
   * Fetches the label for the priority badge based on the issue priority.
   * @param priority The priority of the issue.
   * @returns The label string for the priority badge.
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
   * Formats a date string into a localized date string.
   * @param date The date string to format.
   * @returns The formatted date string or 'N/A' if the date is undefined.
   */
  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR');
  }
}
