import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IssueService } from '../../services/issue.service';
import { ProjectService, Project } from '../../services/project.service';
import { UserService } from '../../services/user.service';
import { GoBackComponent } from '../../components/buttons/go_back.component';

@Component({
  selector: 'app-issue-form',
  standalone: true,
  imports: [CommonModule, FormsModule, GoBackComponent],
  template: `
    <div class="min-h-max p-8">
      <div class="max-w-4xl mx-auto">
        <!-- Header -->
        <div class="mb-4 inline-flex items-center gap-4">
          <app-go-back [route]="backRoute()"></app-go-back>
          <div>
            <h1 class="text-4xl font-bold mb-2">
              @if (isEditMode()) {
                Modifier l'issue
              } @else {
                Nouvelle issue
              }
            </h1>
            @if (project()) {
              <p class="text-gray-400">{{ project()!.name }}</p>
            }
          </div>
        </div>

        <!-- Error message -->
        @if (error()) {
          <div class="card bg-red-500/10 border border-red-500/30 p-4 mb-6">
            <p class="text-red-400">{{ error() }}</p>
          </div>
        }

        <!-- Success message -->
        @if (success()) {
          <div class="card bg-green-500/10 border border-green-500/30 p-4 mb-6">
            <p class="text-green-400">{{ success() }}</p>
          </div>
        }

        <!-- Form -->
        <form (ngSubmit)="onSubmit()" class="card p-8 space-y-6">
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
              placeholder="Titre de l'issue"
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
              placeholder="Description détaillée de l'issue"
              class="input w-full min-h-[150px]"
              rows="6"
            ></textarea>
          </div>

          <!-- Status and Priority -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                @for (option of priorityOptions; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            </div>
          </div>

          <!-- Assigned To -->
          <div>
            <label for="assignedTo" class="label">Assigné à</label>
            <select id="assignedTo" [(ngModel)]="assignedTo" name="assignedTo" class="input w-full">
              <option value="">Non assigné</option>
              @for (user of allUsers(); track user._id || user.id) {
                <option [value]="user._id || user.id">{{ user.name }}</option>
              }
            </select>
          </div>

          <!-- Labels -->
          <div>
            <label for="labels" class="label">Labels</label>
            <input
              id="labels"
              type="text"
              maxlength="129"
              [(ngModel)]="labels"
              name="labels"
              placeholder="Séparez les labels par des virgules (ex: bug, urgent, frontend)"
              class="input w-full"
            />
            <p class="text-sm text-gray-500 mt-1">
              Séparez les labels par des virgules ; 5 labels maximum
            </p>
          </div>

          <!-- Buttons -->
          <div class="flex gap-4 pt-4">
            <app-go-back [route]="backRoute()" [isInForm]="true"></app-go-back>
            <button
              type="submit"
              [disabled]="loading() || title().trim().length < 2"
              [ngClass]="{
                'btn-disabled': loading() || title().trim().length < 2,
                'btn-primary': !loading() && title().trim().length >= 2,
              }"
              class="btn btn-primary flex-1"
            >
              @if (loading()) {
                <div class="flex items-center justify-center gap-2">
                  <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Enregistrement...</span>
                </div>
              } @else {
                @if (isEditMode()) {
                  Mettre à jour l'issue
                } @else {
                  Créer l'issue
                }
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class IssueFormComponent implements OnInit {
  private issueService = inject(IssueService);
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  projectId = signal<string>('');
  issueId = signal<string | null>(null);
  project = signal<Project | null>(null);
  allUsers = signal<any[]>([]);

  isEditMode = signal<boolean>(false);
  loading = signal<boolean>(false);
  error = signal<string>('');
  success = signal<string>('');
  backRoute = signal<string>('');

  // Form fields
  title = signal<string>('');
  description = signal<string>('');
  status = signal<string>('todo');
  priority = signal<string>('medium');
  assignedTo = signal<string>('');
  labels = signal<string>('');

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
   * Component initialization lifecycle hook.
   * It loads the project and issue details based on route parameters.
   */
  async ngOnInit() {
    this.route.params.subscribe(async (params) => {
      const projectId = params['projectId'];
      const issueId = params['issueId'];

      if (projectId) {
        this.projectId.set(projectId);
        await this.loadProject();
        await this.loadUsers();

        if (issueId && issueId !== 'new') {
          this.issueId.set(issueId);
          this.isEditMode.set(true);
          await this.loadIssue();
        }
        this.setBackRoute();
      }
    });
  }

  /**
   * Loads the project details based on the current project ID.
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
   * Loads the issue details based on the current issue ID.
   */
  async loadIssue() {
    try {
      const issue = await this.issueService.getIssueById(this.issueId()!);
      this.title.set(issue.title);
      this.description.set(issue.description || '');
      this.status.set(issue.status);
      this.priority.set(issue.priority);
      this.assignedTo.set(issue.assignedTo?._id || '');
      this.labels.set(issue.labels?.join(', ') || '');
    } catch (err: any) {
      this.error.set(err.message);
    }
  }

  /**
   * Handles the form submission for creating or updating an issue.
   * @returns A promise that resolves when the operation is complete.
   */
  async onSubmit() {
    this.error.set('');
    this.success.set('');

    // Validation
    if (!this.title().trim()) {
      this.error.set('Le titre est requis');
      return;
    } else if (
      this.labels()
        .split(',')
        .some((l) => l.trim().length > 25)
    ) {
      this.error.set('Chaque label ne doit pas dépasser 25 caractères');
      return;
    }

    this.loading.set(true);

    try {
      console.log(this.assignedTo());
      const data = {
        projectId: this.projectId(),
        title: this.title().trim(),
        description: this.description().trim() || undefined,
        priority: this.priority(),
        status: this.status(),
        assignedTo: this.assignedTo() || undefined,
        labels: this.labels()
          .split(',')
          .map((l) => l.trim())
          .filter((l) => l.length > 0),
      };

      if (this.isEditMode()) {
        await this.issueService.updateIssue(this.issueId()!, data);
        this.success.set('Issue mise à jour avec succès !');
        setTimeout(() => {
          this.router.navigate(['/project', this.projectId(), 'issues', this.issueId()]);
        }, 1000);
      } else {
        const newIssue = await this.issueService.createIssue(this.projectId(), data);
        this.success.set('Issue créée avec succès !');
        setTimeout(() => {
          this.router.navigate([
            '/project',
            this.projectId(),
            'issues',
            newIssue._id || newIssue.id,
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
   * Cancels the form and navigates back to the appropriate page.
   */
  setBackRoute() {
    if (this.isEditMode()) {
      this.backRoute.set('/project/' + this.projectId() + '/issues/' + this.issueId());
    } else {
      this.backRoute.set('/project/' + this.projectId() + '/issues');
    }
  }
}
