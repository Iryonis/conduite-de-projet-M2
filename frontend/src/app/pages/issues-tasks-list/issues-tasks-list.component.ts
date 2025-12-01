import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IssueService } from '../../services/issue.service';
import { TaskService } from '../../services/task.service';
import { ProjectService, Project } from '../../services/project.service';
import { UserService } from '../../services/user.service';
import { NewIssueComponent } from '../../components/buttons/new_issue.component';
import { NewTaskComponent } from '../../components/buttons/new_task.component';
import { GoBackComponent } from '../../components/buttons/go_back.component';

interface IssueOrTask {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  assignedTo?: any;
  createdBy?: any;
  createdAt?: string;
  labels?: string[];
  type: 'issue' | 'task';
  issueNumber?: number;
  issue?: {
    _id?: string;
    id?: string;
    issueNumber: number;
    title: string;
  };
  dueDate?: string;
}

@Component({
  selector: 'app-issues-tasks-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NewIssueComponent,
    NewTaskComponent,
    GoBackComponent,
    RouterLink,
  ],
  template: `<div class="min-h-max bg-gray-50 p-8">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-8">
        <div class="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div class="flex items-center gap-2">
              <app-go-back [route]="backRoute()"></app-go-back>
              <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">Issues & Tâches</h1>
            </div>
            @if (project()) {
              <a
                [routerLink]="backRoute()"
                class="flex items-center gap-2 text-gray-600 hover:text-blue-600"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    aria-hidden="true"
                    d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                  />
                </svg>
                <span class=" transition-colors cursor-pointer">
                  Project parent :
                  {{ project()!.name }}
                </span>
              </a>
            }
          </div>
          <div class="flex gap-4">
            <app-new-issue [projectId]="projectId()"></app-new-issue>
            <app-new-task [projectId]="projectId()" [disabled]="thereIsNoIssue()"></app-new-task>
          </div>
        </div>
      </div>

      @if (error()) {
        <div class="card bg-red-50 border border-red-200 p-4 mb-6">
          <p class="text-red-800">{{ error() }}</p>
        </div>
      }

      <div class="card p-6 mb-6">
        <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div class="md:col-span-5">
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (ngModelChange)="onSearchChange()"
              placeholder="Rechercher un titre, une description, un label..."
              class="input w-full"
            />
          </div>

          <div>
            <label class="label">Type</label>
            <select
              [(ngModel)]="selectedType"
              (ngModelChange)="onFilterChange()"
              class="input w-full"
            >
              <option value="">Tous</option>
              <option value="issue">Issues</option>
              <option value="task">Tâches</option>
            </select>
          </div>

          <div>
            <label class="label">Statut</label>
            <select
              [(ngModel)]="selectedStatus"
              (ngModelChange)="onFilterChange()"
              class="input w-full"
            >
              <option value="">Tous</option>
              @for (opt of getCurrentStatusOptions(); track $index) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>

          <div>
            <label class="label">Priorité</label>
            <select
              [(ngModel)]="selectedPriority"
              (ngModelChange)="onFilterChange()"
              class="input w-full"
            >
              <option value="">Toutes</option>
              <option value="low">Basse</option>
              <option value="medium">Moyenne</option>
              <option value="high">Haute</option>
              <option value="critical">Critique</option>
            </select>
          </div>

          <div>
            <label class="label">Assigné à</label>
            <select
              [(ngModel)]="selectedAssignee"
              (ngModelChange)="onFilterChange()"
              class="input w-full"
            >
              <option value="">Tous</option>
              @for (user of allUsers(); track user._id || user.id) {
                <option [value]="user._id || user.id">{{ user.name }}</option>
              }
            </select>
          </div>

          <div class="flex items-end">
            <button (click)="resetFilters()" class="btn btn-ghost w-full">Réinitialiser</button>
          </div>
        </div>
      </div>

      @if (loading()) {
        <div class="text-center py-12">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p class="text-gray-600 mt-4">Chargement...</p>
        </div>
      }

      @if (!loading() && filteredItems().length === 0) {
        <div class="text-center py-12">
          <svg
            class="w-16 h-16 mx-auto mb-4 text-gray-400"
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
          <p class="text-gray-600 text-lg mb-4">Aucun élément trouvé</p>
          <div class="w-50 flex mx-auto flex-col gap-4">
            <app-new-issue [projectId]="projectId()" [text]="newIssueText()"></app-new-issue>
          </div>
        </div>
      }

      @if (!loading() && filteredItems().length > 0) {
        <div class="space-y-4">
          @for (item of paginatedItems(); track item._id || item.id) {
            <div
              (click)="viewItem(item)"
              class="card p-6 transition-all cursor-pointer group border-l-4"
              [class.border-l-blue-600]="item.type === 'issue'"
              [class.border-l-green-600]="item.type === 'task'"
              [class.hover:border-blue-500]="item.type === 'issue'"
              [class.hover:border-green-500]="item.type === 'task'"
            >
              <div class="flex items-start justify-between gap-4">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-3 mb-2 flex-wrap">
                    @if (item.type === 'issue') {
                      <span
                        class="px-2 py-1 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-300 flex items-center gap-1"
                      >
                        <svg
                          class="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          aria-hidden="true"
                        >
                          <path
                            fill-rule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                            clip-rule="evenodd"
                          />
                        </svg>
                        Issue #{{ item.issueNumber }}
                      </span>
                    } @else {
                      <span
                        class="px-2 py-1 rounded text-xs font-semibold bg-green-100 text-green-800 border border-green-300 flex items-center gap-1"
                      >
                        <svg
                          class="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          aria-hidden="true"
                        >
                          <path
                            fill-rule="evenodd"
                            d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                            clip-rule="evenodd"
                          />
                        </svg>
                        Tâche
                      </span>
                    }

                    <span
                      class="px-2 py-1 rounded text-xs font-semibold"
                      [class]="getStatusBadgeClass(item.status)"
                    >
                      {{ getStatusLabel(item.status) }}
                    </span>

                    <span
                      class="px-2 py-1 rounded-full text-xs font-semibold"
                      [class]="getPriorityBadgeClass(item.priority)"
                    >
                      {{ getPriorityLabel(item.priority) }}
                    </span>
                  </div>

                  <h3
                    class="text-xl font-semibold mb-2 transition-colors break-words"
                    [class.group-hover:text-green-600]="item.type === 'task'"
                    [class.group-hover:text-blue-600]="item.type === 'issue'"
                  >
                    {{ item.title }}
                  </h3>

                  @if (item.description) {
                    <p class="text-gray-600 mb-3 line-clamp-2">{{ item.description }}</p>
                  }

                  @if (item.type === 'task' && item.issue) {
                    <div class="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M13 7l5 5m0 0l-5 5m5-5H6"
                        />
                      </svg>
                      <span>Issue: #{{ item.issue.issueNumber }} - {{ item.issue.title }}</span>
                    </div>
                  }

                  <div class="flex flex-wrap flex-row gap-4 text-sm text-gray-600">
                    @if (item.assignedTo) {
                      <div class="flex items-center gap-1">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        <span>{{ item.assignedTo.name }}</span>
                      </div>
                    }

                    @if (item.dueDate && item.type === 'task') {
                      <div
                        class="flex items-center gap-1"
                        [class.text-red-600]="isOverdue(item.dueDate)"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <span>{{ formatDate(item.dueDate) }}</span>
                      </div>
                    }

                    @if (item.labels && item.labels.length > 0) {
                      <div class="flex items-center gap-2">
                        @for (label of item.labels; track $index) {
                          <span class="px-2 py-0.5 bg-gray-200 text-gray-800 rounded text-xs">{{
                            label
                          }}</span>
                        }
                      </div>
                    }
                  </div>
                </div>

                <svg
                  class="w-5 h-5 text-gray-400 transition-colors flex-shrink-0"
                  [class.group-hover:text-green-500]="item.type === 'task'"
                  [class.group-hover:text-blue-500]="item.type === 'issue'"
                  aria-hidden="true"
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

        <!-- Pagination Controls -->
        @if (totalPages() > 1) {
          <div class="mt-8 flex flex-col items-center gap-4">
            <div class="flex items-center gap-2">
              <!-- Previous button -->
              <button
                (click)="previousPage()"
                [disabled]="currentPage() === 1"
                class="btn btn-ghost px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Page précédente"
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
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>

              <div class="flex items-center gap-2">
                @for (page of pageNumbers(); track $index) {
                  @if (page === '...') {
                    <span class="px-3 py-2 text-gray-500" aria-hidden="true">...</span>
                  } @else {
                    <button
                      (click)="goToPage(page)"
                      [class.bg-blue-600]="currentPage() === page"
                      [class.text-white]="currentPage() === page"
                      [class.bg-gray-200]="currentPage() !== page"
                      [class.text-gray-700]="currentPage() !== page"
                      [class.hover:bg-blue-500]="currentPage() === page"
                      [class.hover:bg-gray-300]="currentPage() !== page"
                      class="btn btn-ghost px-3 py-2 min-w-[40px]"
                      [attr.aria-label]="'Aller à la page ' + page"
                      [attr.aria-current]="currentPage() === page ? 'page' : null"
                    >
                      {{ page }}
                    </button>
                  }
                }
              </div>

              <!-- Next button -->
              <button
                (click)="nextPage()"
                [disabled]="currentPage() === totalPages()"
                class="btn btn-ghost px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Page suivante"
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
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>

            <p class="text-sm text-gray-600">
              Page {{ currentPage() }} sur {{ totalPages() }} ({{ itemsPerPage }} éléments affichés
              sur {{ totalItems() }} au total)
            </p>
          </div>
        }

        <div class="mt-6 text-center text-gray-600 space-y-1">
          <p>
            {{ filteredItems().length }} élément(s) sélectionnés sur {{ allItems().length }} au
            total
          </p>
          <p class="text-sm">
            {{ countByType('issue') }} issues • {{ countByType('task') }} tâches
          </p>
        </div>
      }
    </div>
  </div> `,
})
export class IssuesTasksListComponent implements OnInit {
  private issueService = inject(IssueService);
  private taskService = inject(TaskService);
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // ID & Data signals
  projectId = signal<string>('');
  project = signal<Project | null>(null);
  allItems = signal<IssueOrTask[]>([]);
  filteredItems = signal<IssueOrTask[]>([]);
  allUsers = signal<any[]>([]);

  // UI State signals
  loading = signal<boolean>(false);
  error = signal<string>('');
  searchQuery = signal<string>('');

  // Button text signals
  newIssueText = signal<string>('Créer une issue');
  newTaskText = signal<string>('Créer une tâche');
  backRoute = signal<string>('');
  thereIsNoIssue = signal<boolean>(true);

  // Filter signals
  selectedType = signal<string>('');
  selectedStatus = signal<string>('');
  selectedPriority = signal<string>('');
  selectedAssignee = signal<string>('');

  // Pagination signals
  currentPage = signal<number>(1);
  itemsPerPage = 10;

  /**
   * Computed: Get total number of filtered items
   */
  totalItems = () => this.filteredItems().length;

  /**
   * Computed: Get total number of pages
   */
  totalPages = () => Math.ceil(this.filteredItems().length / this.itemsPerPage);

  /**
   * Computed: Get items for the current page
   */
  paginatedItems = () => {
    const start = (this.currentPage() - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredItems().slice(start, end);
  };

  /**
   * Computed: Generate page numbers for pagination UI
   */
  pageNumbers = () => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: (number | string)[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      if (current > 3) pages.push('...');

      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (current < total - 2) pages.push('...');
      pages.push(total);
    }

    return pages;
  };

  /**
   * Lifecycle hook called on component initialization
   * Loads project data, issues, tasks, and users based on route parameters
   */
  async ngOnInit() {
    this.route.params.subscribe(async (params) => {
      const id = params['projectId'];
      if (id) {
        this.projectId.set(id);
        this.backRoute.set(`/project/${id}`);
        await this.loadProject();
        await this.loadAll();
        await this.loadUsers();
      }
    });
  }

  /**
   * Loads the project data based on the current projectId signal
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
   * Loads all issues and tasks based on the current projectId signal and applied filters
   */
  async loadAll() {
    this.loading.set(true);
    this.error.set('');

    try {
      const filters = {
        status: this.selectedStatus() || undefined,
        priority: this.selectedPriority() || undefined,
        assignedTo: this.selectedAssignee() || undefined,
      };

      const issues = await this.issueService.getIssuesByProject(this.projectId(), filters);
      const issueItems: IssueOrTask[] = issues.map((i) => ({ ...i, type: 'issue' as const }));

      const taskPromises = issues.map((issue) =>
        this.taskService.getTasksByIssue(issue._id || issue.id!, filters),
      );
      const tasksArrays = await Promise.all(taskPromises);
      const taskItems: IssueOrTask[] = tasksArrays.flatMap((tasks, index) =>
        tasks.map((t) => ({
          ...t,
          type: 'task' as const,
          issue: {
            _id: issues[index]._id,
            id: issues[index].id,
            issueNumber: issues[index].issueNumber,
            title: issues[index].title,
          },
        })),
      );

      const combined = [...issueItems, ...taskItems];

      combined.sort((a, b) => {
        const aIsDone = a.status === 'done';
        const bIsDone = b.status === 'done';

        if (aIsDone && !bIsDone) return 1;
        if (!aIsDone && bIsDone) return -1;
        return 0;
      });

      this.allItems.set(combined);
      this.thereIsNoIssue.set(issues.length === 0);
      this.applyFilters();
    } catch (err: any) {
      this.error.set(err.message);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Loads all users
   */
  async loadUsers() {
    try {
      const project = await this.projectService.getProjectById(this.projectId());
      const members = [project.owner];
      for (const member of project.members || []) {
        members.push(member.user);
      }
      this.allUsers.set(members);
    } catch (err: any) {
      console.error('Erreur lors du chargement des utilisateurs:', err);
    }
  }

  /**
   * Applies filters to the list of all items based on search query and selected type
   */
  applyFilters() {
    const query = this.searchQuery().toLowerCase();
    const typeFilter = this.selectedType();

    let filtered = this.allItems();

    if (typeFilter) {
      filtered = filtered.filter((item) => item.type === typeFilter);
    }

    if (query) {
      filtered = filtered.filter((item) => {
        return (
          item.title.toLowerCase().includes(query) ||
          item.labels?.some((label) => label.toLowerCase().includes(query)) ||
          item.description?.toLowerCase().includes(query) ||
          (item.type === 'issue' && item.issueNumber?.toString().includes(query))
        );
      });
    }

    this.filteredItems.set(filtered);
    this.currentPage.set(1);
  }

  /**
   * Handles changes in the search input
   */
  onSearchChange() {
    this.applyFilters();
  }

  /**
   * Handles changes in the filter selections
   */
  onFilterChange() {
    this.loadAll();
  }

  /**
   * Resets all filters to their default values
   */
  resetFilters() {
    this.selectedType.set('');
    this.selectedStatus.set('');
    this.selectedPriority.set('');
    this.selectedAssignee.set('');
    this.searchQuery.set('');
    this.loadAll();
  }

  /**
   * Returns the current status options for filtering
   */
  getCurrentStatusOptions() {
    return [
      { value: 'todo', label: 'Ouvert' },
      { value: 'in_progress', label: 'En cours' },
      { value: 'done', label: 'Fermé' },
    ];
  }

  /**
   * Navigates to the detail view of the selected issue or task
   */
  viewItem(item: IssueOrTask) {
    if (item.type === 'issue') {
      this.router.navigate(['/project', this.projectId(), 'issues', item._id || item.id]);
    } else {
      const issueId =
        typeof item.issue === 'string' ? item.issue : item.issue?._id || item.issue?.id;
      this.router.navigate([
        '/project',
        this.projectId(),
        'issues',
        issueId,
        'tasks',
        item._id || item.id,
      ]);
    }
  }

  /**
   * Navigates to the create new issue view
   */
  createIssue() {
    this.router.navigate(['/project', this.projectId(), 'issues', 'new']);
  }

  /**
   * Count items by type
   * @param type - 'issue' or 'task'
   * @returns the count of items of the specified type
   */
  countByType(type: 'issue' | 'task'): number {
    return this.filteredItems().filter((item) => item.type === type).length;
  }

  /**
   * Returns the CSS class for the status badge based on the status value
   * @param status - The status of the item
   * @returns The CSS class for the status badge
   */
  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      todo: 'todo_status',
      in_progress: 'in_progress_status',
      done: 'done_status',
    };
    return classes[status] || classes['todo'];
  }

  /**
   * Returns the label for the status based on the status value
   * @param status - The status of the item
   * @returns The label for the status
   */
  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      todo: 'Ouvert',
      in_progress: 'En cours',
      done: 'Fermé',
    };
    return labels[status] || status;
  }

  /**
   * Returns the CSS class for the priority badge based on the priority value
   * @param priority - The priority of the item
   * @returns The CSS class for the priority badge
   */
  getPriorityBadgeClass(priority: string): string {
    const classes: Record<string, string> = {
      low: 'low_priority',
      medium: 'medium_priority',
      high: 'high_priority',
      critical: 'critical_priority',
    };
    return classes[priority] || classes['medium'];
  }

  /**
   * Returns the label for the priority based on the priority value
   * @param priority - The priority of the item
   * @returns The label for the priority
   */
  getPriorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      critical: 'Critique',
    };
    return labels[priority] || priority;
  }

  /**
   * Formats a date string to a localized French date string
   * @param date - The date string to format
   * @returns The formatted date string or 'N/A' if the date is undefined
   */
  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR');
  }

  /**
   * Checks if a given due date is overdue
   * @param dueDate - The due date to check
   * @returns True if the due date is in the past, false otherwise
   */
  isOverdue(dueDate: string): boolean {
    return new Date(dueDate) < new Date();
  }

  /**
   * Navigate to previous page
   */
  previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((p) => p - 1);
      this.scrollToTop();
    }
  }

  /**
   * Navigate to next page
   */
  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((p) => p + 1);
      this.scrollToTop();
    }
  }

  /**
   * Navigate to specific page
   * @param page - Page number to navigate to
   */
  goToPage(page: number | string): void {
    if (typeof page === 'number' && page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.scrollToTop();
    }
  }

  /**
   * Scroll to top of page smoothly
   */
  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
