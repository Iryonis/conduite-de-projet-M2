import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, User } from '../../services/auth.service';
import { ProjectService, Project } from '../../services/project.service';
import { UserService } from '../../services/user.service';
import { GoBackComponent } from '../../components/buttons/go_back.component';

@Component({
  standalone: true,
  selector: 'app-project-form',
  imports: [CommonModule, FormsModule, GoBackComponent],
  template: `
    <div class="min-h-max bg-gray-50">
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="mb-6 sm:mb-8">
          <div class="flex items-center gap-3 mb-4">
            <app-go-back [route]="backRoute()"></app-go-back>
            <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">
              {{ isEditMode() ? 'Modifier le projet' : 'Créer un projet' }}
            </h1>
          </div>

          @if (pageLoading) {
            <div class="flex justify-center items-center h-64">
              <div class="text-lg text-gray-600">Chargement...</div>
            </div>
          } @else {
            <div class="card w-full">
              <form (ngSubmit)="submit()" class="space-y-6">
                <div>
                  <label class="label" for="name"
                    >Nom du projet<span class="text-red-500">*</span></label
                  >
                  <input
                    id="name"
                    name="name"
                    maxlength="100"
                    class="input w-full"
                    [(ngModel)]="name"
                    required
                    minlength="2"
                    [disabled]="loading"
                    autocomplete="off"
                  />
                  @if (name.trim().length > 0 && name.trim().length < 2) {
                    <p class="text-sm text-red-600 mt-1">
                      Le nom doit contenir entre 2 et 100 caractères.
                    </p>
                  }
                </div>

                <div>
                  <label class="label" for="description">Description</label>
                  <textarea
                    id="description"
                    name="description"
                    maxlength="1000"
                    class="input w-full min-h-[100px] resize-vertical"
                    [(ngModel)]="description"
                    [disabled]="loading"
                  ></textarea>
                </div>

                @if (isEditMode()) {
                  <div>
                    <label class="label" for="status">Statut du projet</label>
                    <select
                      id="status"
                      name="status"
                      class="input w-full"
                      [(ngModel)]="status"
                      [disabled]="loading || !isEditMode"
                      [class.bg-red-100]="status === 'archived'"
                      [class.bg-yellow-100]="status === 'on_hold'"
                      [class.bg-green-100]="status === 'active'"
                    >
                      <option value="active" class="bg-green-100">Actif</option>
                      <option value="on_hold" class="bg-yellow-100">En attente</option>
                      <option value="archived" class="bg-red-100">Archivé</option>
                    </select>
                  </div>
                }

                <!-- Documentation links inputs --->
                <div class="space-y-2">
                  <span class="label" for="documentation"
                    >Documentation
                    <span class="ml-5 text-xs font-semibold text-red-600"
                      >AVERTISSEMENT : Issue tracker n'est pas responsable de la sécurité des liens
                      fournis.</span
                    ></span
                  >
                  <div class="flex flex-row items-center justify-between gap-3">
                    <label
                      class="translate-x-18 text-sm font-semibold text-slate-700 inline-flex items-center gap-2"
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

                      Utilisateur</label
                    ><input
                      type="url"
                      class="input w-8/10"
                      [(ngModel)]="userDocumentation"
                      id="userDocumentation"
                      name="userDocumentation"
                      placeholder="URL de la documentation utilisateur"
                      [disabled]="loading"
                    />
                  </div>
                  <div class="flex flex-row items-center justify-between gap-3">
                    <label
                      class="translate-x-18 text-sm font-semibold text-slate-700 inline-flex items-center gap-2"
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
                      Administrateur</label
                    ><input
                      type="url"
                      class="input w-8/10"
                      [(ngModel)]="adminDocumentation"
                      id="adminDocumentation"
                      name="adminDocumentation"
                      placeholder="URL de la documentation administrateur"
                      [disabled]="loading"
                    />
                  </div>
                  <div class="flex flex-row items-center justify-between gap-3">
                    <label
                      class="translate-x-18 text-sm font-semibold text-slate-700 inline-flex items-center gap-2"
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
                      Développeur</label
                    ><input
                      type="url"
                      class="input w-8/10"
                      [(ngModel)]="devDocumentation"
                      id="developerDocumentation"
                      name="developerDocumentation"
                      placeholder="URL de la documentation développeur"
                      [disabled]="loading"
                    />
                  </div>
                </div>

                <div>
                  <label class="label" for="user-search">Ajouter des utilisateurs</label>
                  <div class="relative">
                    <input
                      id="user-search"
                      name="user-search"
                      class="input w-full"
                      placeholder="Rechercher par nom ou email..."
                      [(ngModel)]="searchQuery"
                      (ngModelChange)="onSearchChange()"
                      [disabled]="loading"
                      autocomplete="off"
                    />
                    @if (usersResults.length && searchQuery) {
                      <div
                        class="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded shadow-sm max-h-44 overflow-auto"
                      >
                        @for (u of usersResults; track u.email) {
                          <button
                            type="button"
                            (click)="addUser(u)"
                            class="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                          >
                            <div>
                              <div class="text-sm font-medium text-slate-900">{{ u.name }}</div>
                              <div class="text-xs text-slate-500">{{ u.email }}</div>
                            </div>
                            <div class="text-sm font-bold text-blue-600 hover:text-blue-800">
                              Ajouter
                            </div>
                          </button>
                        }
                      </div>
                    }
                  </div>

                  <div class="mt-3 flex flex-wrap gap-2">
                    <span
                      *ngFor="let u of selectedUsers"
                      class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-sm"
                    >
                      <span class="font-medium">{{ u.name }}</span>
                      <button
                        type="button"
                        (click)="removeUser(u)"
                        class="text-3xl text-red-600 cursor-pointer -translate-y-0.5"
                      >
                        ×
                      </button>
                    </span>
                    @if (!selectedUsers.length) {
                      <div class="text-xs text-slate-500">Aucun utilisateur ajouté</div>
                    }
                  </div>
                </div>

                @if (error) {
                  <div class="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p class="text-sm text-red-800">{{ error }}</p>
                  </div>
                }

                <!-- Buttons -->
                <div class="flex gap-4 pt-4">
                  <app-go-back [route]="backRoute()" [isInForm]="true"></app-go-back>
                  <button
                    type="submit"
                    [disabled]="loading || name.trim().length < 2"
                    [ngClass]="{
                      'btn-disabled': loading || name.trim().length < 2,
                      'btn-primary': !loading && name.trim().length >= 2,
                    }"
                    class="btn btn-primary flex-1"
                  >
                    @if (loading) {
                      <div class="flex items-center justify-center gap-2">
                        <div
                          class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
                        ></div>
                        <span>Chargement...</span>
                      </div>
                    } @else {
                      @if (isEditMode()) {
                        Modifier le projet
                      } @else {
                        Créer le projet
                      }
                    }
                  </button>
                </div>
              </form>
            </div>
          }
        </div>
      </main>
    </div>
  `,
})
export class ProjectFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private projectService = inject(ProjectService);
  private userService = inject(UserService);

  // Form states
  name = '';
  description = '';
  userDocumentation = '';
  adminDocumentation = '';
  devDocumentation = '';
  status: 'active' | 'on_hold' | 'archived' = 'active';
  searchQuery = '';
  usersResults: User[] = [];
  selectedUsers: User[] = [];
  loading = false;
  pageLoading = true;
  error = '';

  // Mode
  isEditMode = signal<boolean>(false);
  projectId?: string;
  currentProject?: Project;

  private searchTimer?: any;
  private allUsers: User[] = [];
  backRoute = signal<string>('');

  /**
   * Determine mode (creation or edition) and loads necessary data
   */
  async ngOnInit() {
    try {
      this.projectId = this.route.snapshot.paramMap.get('id') || undefined;
      this.isEditMode.set(!!this.projectId);

      this.allUsers = await this.userService.getAllUsers();

      if (this.isEditMode() && this.projectId) {
        await this.loadProject();
      }
    } catch (err: any) {
      this.error = err.message || 'Erreur lors du chargement';
    } finally {
      this.setBackRoute();
      this.pageLoading = false;
    }
  }

  /**
   * Load the project data for edition
   * @returns void
   */
  private async loadProject() {
    if (!this.projectId) return;

    try {
      this.currentProject = await this.projectService.getProjectById(this.projectId);

      // Fill the form with project data
      this.name = this.currentProject.name;
      this.description = this.currentProject.description || '';
      this.userDocumentation = this.currentProject.documentation?.user || '';
      this.adminDocumentation = this.currentProject.documentation?.admin || '';
      this.devDocumentation = this.currentProject.documentation?.dev || '';
      this.status = (this.currentProject.status as 'active' | 'on_hold' | 'archived') || 'active';

      const members = this.currentProject.members || [];
      const ownerId = this.currentProject.owner?._id;
      this.selectedUsers = members
        .map((member: any) => member.user)
        .filter((user: User | undefined) => !!user && user._id !== ownerId) as User[];

      // Check if the user is the owner or throw error
      if (this.currentProject.owner?._id !== this.auth.currentUser?._id) {
        throw new Error("Vous n'avez pas les droits pour modifier ce projet");
      }
    } catch (err: any) {
      throw new Error(err.message || 'Erreur lors du chargement du projet');
    }
  }

  /**
   * Search users when the search query changes
   * @returns void
   */
  onSearchChange() {
    this.error = '';
    if (this.searchTimer) clearTimeout(this.searchTimer);
    const q = this.searchQuery?.trim();
    if (!q) {
      this.usersResults = [];
      return;
    }
    this.searchTimer = setTimeout(() => this.searchUsers(q), 300);
  }

  /**
   * Search users based on the query
   * @param query - The query
   */
  private searchUsers(query: string) {
    const q = query.toLowerCase();
    const selectedEmails = new Set(this.selectedUsers.map((u) => u.email));

    this.usersResults = this.allUsers.filter(
      (user) =>
        !selectedEmails.has(user.email) &&
        (user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q)) &&
        user._id !== this.auth.currentUser?._id,
    );
  }

  /**
   * Add a user to the selected users list
   * @param u - User to add
   */
  addUser(u: User) {
    if (!this.selectedUsers.find((s) => s.email === u.email)) {
      this.selectedUsers.push(u);
    }
    this.searchQuery = '';
    this.usersResults = [];
  }

  /**
   * Remove a user from the selected users list
   * @param u - User to remove
   */
  removeUser(u: User) {
    this.selectedUsers = this.selectedUsers.filter((s) => s.email !== u.email);
  }

  /**
   * Submit the form to create or update the project
   * @returns void
   */
  async submit() {
    if (this.loading) return;
    this.error = '';

    if (!this.name.trim()) {
      this.error = 'Le nom du projet est requis.';
      return;
    }

    this.loading = true;
    try {
      if (this.isEditMode() && this.projectId) {
        // Edit mode
        await this.projectService.updateProject(this.projectId, {
          name: this.name.trim(),
          description: this.description.trim(),
          status: this.status,
        });

        // Handle member changes
        await this.updateProjectMembers();

        // Update documentation links
        await this.projectService.updateDocumentation(this.projectId, {
          user: this.userDocumentation,
          admin: this.adminDocumentation,
          dev: this.devDocumentation,
        });

        await this.router.navigate(['/project', this.projectId]);
      } else {
        // Create mode
        const res = await this.projectService.createProject(
          this.name.trim(),
          this.description.trim(),
          this.selectedUsers.map((u) => u.email),
        );

        const projectId = res._id || res.id || '';

        // Set documentation links
        await this.projectService.updateDocumentation(projectId, {
          user: this.userDocumentation,
          admin: this.adminDocumentation,
          dev: this.devDocumentation,
        });

        await this.router.navigate(['/project', projectId]);
      }
    } catch (err: any) {
      console.error('Project operation error', err);
      this.error =
        err?.message ||
        `Erreur lors de la ${this.isEditMode() ? 'modification' : 'création'} du projet.`;
    } finally {
      this.loading = false;
    }
  }

  /**
   * Handle updating project members in edit mode
   * @returns void
   */
  private async updateProjectMembers() {
    if (!this.projectId || !this.currentProject) return;

    // Compare current members with new ones
    const currentMembers: User[] = (this.currentProject.members || [])
      .map((m: any) => m.user)
      .filter((u: any) => !!u) as User[];
    const newMembers = this.selectedUsers;

    const currentMemberIds = new Set(currentMembers.map((m) => m._id || m.id));
    const newMemberIds = new Set(newMembers.map((m) => m._id || m.id));

    const membersToAdd = newMembers.filter((m) => !currentMemberIds.has(m._id || m.id));

    const membersToRemove: User[] = currentMembers.filter(
      (m) =>
        !newMemberIds.has(m._id || m.id) && // Isn't in new members
        (m._id || m.id) !== this.currentProject?.owner?._id, // Isn't the owner
    );

    // Add new members
    for (const member of membersToAdd) {
      try {
        await this.projectService.addMember(this.projectId, member._id || member.id || '');
      } catch (err) {
        console.warn(`Error adding ${member.name}:`, err);
      }
    }

    // Remove old members
    for (const member of membersToRemove) {
      try {
        await this.projectService.removeMember(this.projectId, member._id || member.id || '');
      } catch (err) {
        console.warn(`Error removing ${member.name}:`, err);
      }
    }
  }

  /**
   * Set the back navigation route based on the current mode (edit or create).
   * @return void
   */
  setBackRoute() {
    if (this.isEditMode() && this.projectId) {
      this.backRoute.set('/project/' + this.projectId);
    } else {
      this.backRoute.set('/dashboard');
    }
  }
}
