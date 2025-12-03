import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task.service';
import { IssueService, Issue } from '../../services/issue.service';
import { ProjectService } from '../../services/project.service';
import { GoBackComponent } from '../../components/buttons/go_back.component';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule, GoBackComponent],
  template: `
    <div class="min-h-max bg-gray-50 p-8">
      <div class="max-w-4xl mx-auto">
        <!-- Header -->
        <div class="mb-4 inline-flex items-center gap-4">
          <app-go-back [route]="backRoute()"></app-go-back>

          <h1 class="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            @if (isEditMode()) {
              Modifier la tâche
            } @else {
              Nouvelle tâche
            }
          </h1>
        </div>

        <!-- Error message -->
        @if (error()) {
          <div class="card bg-red-50 border border-red-200 p-4 mb-6">
            <p class="text-red-800">{{ error() }}</p>
          </div>
        }

        <!-- Success message -->
        @if (success()) {
          <div class="card bg-green-50 border border-green-200 p-4 mb-6">
            <p class="text-green-800">{{ success() }}</p>
          </div>
        }

        <!-- Form -->
        <form (ngSubmit)="onSubmit()" class="card space-y-6">
          <!-- Issue Selection (only in creation mode) -->
          @if (!isEditMode()) {
            <div>
              <label for="issue" class="label"
                >Issue<span class="text-red-500">*</span> (Sélectionnez l'issue parente)</label
              >
              <select
                id="issue"
                [(ngModel)]="selectedIssueId"
                (ngModelChange)="onIssueChange()"
                name="issue"
                class="input w-full"
                required
              >
                <option value="">-- Sélectionnez une issue --</option>
                @for (iss of availableIssues(); track iss._id || iss.id) {
                  <option [value]="iss._id || iss.id">
                    #{{ iss.issueNumber }} - {{ iss.title }}
                  </option>
                }
              </select>
            </div>
          } @else if (issue()) {
            <div class="card bg-blue-50 border border-blue-200 p-4">
              <p class="text-blue-900">
                <strong>Issue parente:</strong> #{{ issue()!.issueNumber }} - {{ issue()!.title }}
              </p>
            </div>
          }

          <!-- Title -->
          <div>
            <label for="title" class="label">Titre<span class="text-red-500">*</span></label>
            <input
              id="title"
              type="text"
              minlength="2"
              maxlength="100"
              [(ngModel)]="title"
              name="title"
              placeholder="Titre de la tâche"
              class="input w-full"
              required
            />
          </div>

          <!-- Description -->
          <div>
            <label for="description" class="label">Description</label>
            <textarea
              id="description"
              maxlength="1000"
              [(ngModel)]="description"
              name="description"
              placeholder="Description détaillée de la tâche"
              class="input w-full min-h-[120px]"
              rows="5"
            ></textarea>
          </div>

          <!-- Status, Priority, Due Date -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <!-- Status -->
            <div>
              <label for="status" class="label">Statut</label>
              <select id="status" [(ngModel)]="status" name="status" class="input w-full">
                @if (isEditMode()) {
                  @for (option of statusOptions; track option.value) {
                    <option [value]="option.value">{{ option.label }}</option>
                  }
                } @else {
                  @for (option of statusOptions.slice(0, 1); track option.value) {
                    <option [value]="option.value">{{ option.label }}</option>
                  }
                }
              </select>
            </div>

            <!-- Priority -->
            <div>
              <label for="priority" class="label">Priorité</label>
              <select id="priority" [(ngModel)]="priority" name="priority" class="input w-full">
                @for (option of priorityOptions; track $index) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            </div>

            <!-- Due Date -->
            <div>
              <label for="dueDate" class="label">Date d'échéance</label>
              <input
                id="dueDate"
                type="date"
                [(ngModel)]="dueDate"
                name="dueDate"
                class="input w-full"
              />
            </div>
          </div>

          <!-- Assigned To -->
          <div>
            <label for="assignedTo" class="label">Assigné à</label>
            <select id="assignedTo" [(ngModel)]="assignedTo" name="assignedTo" class="input w-full">
              <option value="">Non assigné</option>
              @for (user of allUsers(); track $index) {
                <option [value]="user._id || user.id">{{ user.name }}</option>
              }
            </select>
          </div>

          <!-- Buttons -->
          <div class="flex gap-4 pt-4">
            <app-go-back [route]="backRoute()" [isInForm]="true"></app-go-back>
            <button
              type="submit"
              [disabled]="loading() || !selectedIssueId() || title().trim().length < 2"
              [ngClass]="{
                'btn-disabled': loading() || !selectedIssueId() || title().trim().length < 2,
                'btn-green': !loading() && selectedIssueId() && title().trim().length >= 2,
              }"
              class="btn flex-1"
            >
              @if (loading()) {
                <div class="flex items-center justify-center gap-2">
                  <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Enregistrement...</span>
                </div>
              } @else {
                @if (isEditMode()) {
                  Mettre à jour
                } @else {
                  Créer la tâche
                }
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class TaskFormComponent implements OnInit {
  private taskService = inject(TaskService);
  private issueService = inject(IssueService);
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // Route parameters
  projectId = signal<string>('');
  issueId = signal<string>('');
  taskId = signal<string | null>(null);
  issue = signal<Issue | null>(null);
  allUsers = signal<any[]>([]);
  availableIssues = signal<Issue[]>([]);
  backRoute = signal<string>('');

  // State signals
  isEditMode = signal<boolean>(false);
  loading = signal<boolean>(false);
  error = signal<string>('');
  success = signal<string>('');

  // Form fields
  selectedIssueId = signal<string>('');
  title = signal<string>('');
  description = signal<string>('');
  status = signal<string>('todo');
  priority = signal<string>('medium');
  assignedTo = signal<string>('');
  dueDate = signal<string>('');

  statusOptions = [
    { value: 'todo', label: 'Ouvert' },
    { value: 'in_progress', label: 'En cours' },
    { value: 'done', label: 'Fermé' },
  ];

  priorityOptions = [
    { value: 'low', label: 'Basse' },
    { value: 'medium', label: 'Moyenne' },
    { value: 'high', label: 'Haute' },
    { value: 'critical', label: 'Critique' },
  ];

  /**
   * Initialization logic for the component.
   * It handles route parameters to determine if the form is in creation or edit mode,
   * loads necessary data such as users and issues, and sets the back navigation route.
   * @return void
   */
  async ngOnInit() {
    this.route.params.subscribe(async (params) => {
      const projectId = params['projectId'];
      const issueId = params['issueId'];
      const taskId = params['taskId'];

      if (projectId) {
        this.projectId.set(projectId);
        await this.loadUsers();

        // Edit mode
        if (issueId && taskId && taskId !== 'new') {
          this.issueId.set(issueId);
          this.taskId.set(taskId);
          this.isEditMode.set(true);

          await this.loadIssue();
          await this.loadTask();
        } else if (issueId && issueId !== 'new') {
          // New mode with preselected issue
          this.selectedIssueId.set(issueId);
          await this.onIssueChange();
        }
        await this.loadAvailableIssues();
        this.setBackRoute();
      }
    });
  }

  /**
   * Load available issues for the current project.
   * In creation mode, it filters out closed issues.
   * @return void
   */
  async loadAvailableIssues() {
    try {
      const issues = await this.taskService.getIssuesByProject(this.projectId());
      // Filter out closed issues for creation mode
      const openIssues = this.isEditMode() ? issues : issues.filter((iss) => iss.status !== 'done');

      const normalized = openIssues.map((iss) => ({
        ...iss,
        title: iss.title ?? '',
      }));

      this.availableIssues.set(normalized as Issue[]);
    } catch (err: any) {
      console.error('Erreur lors du chargement des issues:', err);
    }
  }

  /**
   * Handle changes to the selected issue.
   * Loads the issue details based on the selected issue ID.
   * @return void
   */
  async onIssueChange() {
    const issueIdValue = this.selectedIssueId();
    if (issueIdValue) {
      try {
        const issue = await this.issueService.getIssueById(issueIdValue);
        this.issue.set(issue);
        this.issueId.set(issueIdValue);
      } catch (err: any) {
        this.error.set(err.message);
      }
    }
  }

  /**
   * Load issue details based on the issueId signal.
   * @return void
   */
  async loadIssue() {
    try {
      const issue = await this.issueService.getIssueById(this.issueId());
      this.issue.set(issue);
      this.selectedIssueId.set(this.issueId());
    } catch (err: any) {
      this.error.set(err.message);
    }
  }

  /**
   * Load all users of the project for assignment options.
   * @return void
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
   * Load task details based on the taskId signal.
   * @return void
   */
  async loadTask() {
    try {
      const task = await this.taskService.getTaskById(this.taskId()!);
      this.title.set(task.title);
      this.description.set(task.description || '');
      this.status.set(task.status);
      this.priority.set(task.priority);
      this.assignedTo.set(task.assignedTo?._id || '');
      this.dueDate.set(task.dueDate ? task.dueDate.split('T')[0] : '');
    } catch (err: any) {
      this.error.set(err.message);
    }
  }

  /**
   * Handle form submission for creating or updating a task.
   * Validates input fields and interacts with the task service.
   * @return void
   */
  async onSubmit() {
    this.error.set('');
    this.success.set('');

    if (!this.title().trim()) {
      this.error.set('Le titre est requis.');
      return;
    }

    if (!this.selectedIssueId()) {
      this.error.set('Vous devez sélectionner une issue.');
      return;
    }

    this.loading.set(true);

    try {
      const data = {
        title: this.title().trim(),
        description: this.description().trim() || undefined,
        status: this.status(),
        priority: this.priority(),
        assignedTo: this.assignedTo() || undefined,
        dueDate: this.dueDate() || undefined,
      };

      if (this.isEditMode()) {
        await this.taskService.updateTask(this.taskId()!, data);
        this.success.set('Tâche mise à jour avec succès !');
        setTimeout(() => {
          this.router.navigate([
            '/project',
            this.projectId(),
            'issues',
            this.selectedIssueId(),
            'tasks',
            this.taskId(),
          ]);
        }, 1000);
      } else {
        const newTask = await this.taskService.createTask(this.selectedIssueId(), data);
        this.success.set('Tâche créée avec succès !');
        setTimeout(() => {
          this.router.navigate([
            '/project',
            this.projectId(),
            'issues',
            this.selectedIssueId(),
            'tasks',
            newTask._id || newTask.id,
          ]);
        }, 1000);
      }
    } catch (err: any) {
      this.error.set(err.message);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Set the back navigation route based on the current mode (edit or create).
   * @return void
   */
  setBackRoute() {
    if (this.isEditMode()) {
      this.backRoute.set(
        '/project/' +
          this.projectId() +
          '/issues/' +
          this.selectedIssueId() +
          '/tasks/' +
          this.taskId(),
      );
    } else {
      this.backRoute.set('/project/' + this.projectId() + '/issues');
    }
  }
}
