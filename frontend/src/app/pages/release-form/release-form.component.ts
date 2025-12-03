import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReleaseService } from '../../services/release.service';
import { ProjectService, type Project } from '../../services/project.service';
import { GoBackComponent } from '../../components/buttons/go_back.component';

/**
 * Component to create or edit a release
 */
@Component({
  selector: 'app-release-form',
  standalone: true,
  imports: [CommonModule, FormsModule, GoBackComponent],
  template: `
    <div class="min-h-screen bg-gray-50 p-6">
      <div class="max-w-3xl mx-auto">
        <!-- Header -->
        <div class="flex items-center gap-4 mb-6">
          <app-go-back [route]="backRoute()"></app-go-back>
          <h1 class="text-3xl font-bold text-gray-900">
            {{ isEditMode() ? 'Modifier la release' : 'Nouvelle release' }}
          </h1>
        </div>

        <!-- Error message -->
        @if (error()) {
          <div class="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {{ error() }}
          </div>
        }

        <!-- Success message -->
        @if (success()) {
          <div class="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
            {{ success() }}
          </div>
        }

        <!-- Form -->
        <div class="card">
          <form (ngSubmit)="handleSubmit($event)">
            <!-- Version -->
            <div class="mb-4">
              <label for="version" class="label">
                Version<span class="text-red-500">*</span>
              </label>
              <div class="flex items-center gap-2">
                <span>V</span>
                <input
                  type="text"
                  id="version"
                  [(ngModel)]="version"
                  name="version"
                  maxlength="14"
                  required
                  placeholder="1.0.0"
                  class="input"
                  [disabled]="loading()"
                />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Format recommandé : 1.2.3 (1 -> majeur, 2 -> mineur, 3 -> patch)
              </p>
            </div>

            <!-- Title -->
            <div class="mb-4">
              <label for="title" class="label"> Titre<span class="text-red-500">*</span> </label>
              <input
                type="text"
                id="title"
                [(ngModel)]="title"
                name="title"
                maxlength="100"
                required
                placeholder="Titre de la release"
                class="input"
                [disabled]="loading()"
              />
            </div>

            <!-- Description -->
            <div class="mb-4">
              <label for="description" class="label"> Description </label>
              <textarea
                id="description"
                [(ngModel)]="description"
                name="description"
                rows="8"
                maxlength="1000"
                placeholder="Description détaillée de la release..."
                class="input"
                [disabled]="loading()"
              ></textarea>
              <p class="text-xs text-gray-500 mt-1">
                Vous pouvez décrire les nouvelles fonctionnalités, corrections de bugs, etc.
              </p>
            </div>

            <!-- URL -->
            <div class="mb-6">
              <label for="url" class="label"> Lien </label>
              <input
                type="url"
                id="url"
                [(ngModel)]="url"
                name="url"
                placeholder="https://github.com/user/repo/releases/tag/v1.0.0"
                class="input"
                [disabled]="loading()"
              />
              <p class="text-xs text-gray-500 mt-1">
                Lien optionnel vers le stockage de la release (GitHub, GitLab, etc.)
              </p>
            </div>

            <!-- Buttons -->
            <div class="flex gap-4 pt-4">
              <app-go-back [route]="backRoute()" [isInForm]="true"></app-go-back>
              <button
                type="submit"
                [disabled]="loading() || !version().trim() || title().trim().length < 2"
                [ngClass]="{
                  'btn-disabled': loading() || !version().trim() || title().trim().length < 2,
                  'btn-primary': !loading() && version().trim() && title().trim().length >= 2,
                }"
                class="btn btn-purple flex-1"
              >
                @if (loading()) {
                  <div class="flex items-center justify-center gap-2">
                    <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Chargement...</span>
                  </div>
                } @else {
                  @if (isEditMode()) {
                    Mettre à jour la release
                  } @else {
                    Créer la release
                  }
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ReleaseFormComponent implements OnInit {
  private releaseService = inject(ReleaseService);
  private projectService = inject(ProjectService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  projectId = signal<string>('');
  releaseId = signal<string>('');
  project = signal<Project | null>(null);
  isEditMode = signal(false);
  backRoute = signal<string>('/');

  version = signal('');
  title = signal('');
  description = signal('');
  url = signal('');

  loading = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const projectId = this.route.snapshot.paramMap.get('projectId');
    const releaseId = this.route.snapshot.paramMap.get('releaseId');

    if (!projectId) {
      this.error.set('Project ID not found.');
      return;
    }

    this.projectId.set(projectId);
    await this.loadProject();

    if (releaseId) {
      this.releaseId.set(releaseId);
      this.isEditMode.set(true);
      await this.loadRelease();
    }
    this.backRoute.set('/project/' + this.projectId() + '/releases');
  }

  /**
   * Load the project details
   */
  private async loadProject(): Promise<void> {
    try {
      const project = await this.projectService.getProjectById(this.projectId());
      this.project.set(project);
    } catch (err: any) {
      console.error('Error loading project:', err);
    }
  }

  /**
   * Load the release for editing
   * It pre-fills the form fields with existing data
   */
  private async loadRelease(): Promise<void> {
    try {
      const release = await this.releaseService.getReleaseById(this.releaseId());

      // Remove leading 'V' or 'v' from version for editing
      const versionStr =
        release.version.startsWith('V') || release.version.startsWith('v')
          ? release.version.substring(1)
          : release.version;
      this.version.set(versionStr);
      this.title.set(release.title);
      this.description.set(release.description ?? '');
      this.url.set(release.url ?? '');
    } catch (err: any) {
      this.error.set(err.message ?? 'Erreur lors du chargement de la release.');
    }
  }

  /**
   * Handle form submission
   */
  async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();

    if (!this.version().trim() || !this.title().trim()) {
      this.error.set('La version et le titre sont requis.');
      return;
    } else if (!this.isVersionValid()) {
      this.error.set(
        'Format de version invalide : Utilisez le format 1.0.0 (nombres séparés par des points).',
      );
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);

    try {
      const releaseData = {
        version: 'V' + this.version().trim(),
        title: this.title().trim(),
        description: this.description().trim() || undefined,
        url: this.url().trim() || undefined,
      };

      if (this.isEditMode()) {
        await this.releaseService.updateRelease(this.releaseId(), releaseData);
        this.success.set('Release modifiée avec succès !');
      } else {
        const newRelease = await this.releaseService.createRelease(this.projectId(), releaseData);
        this.success.set('Release créée avec succès !');
        this.releaseId.set(newRelease._id ?? newRelease.id ?? '');
      }

      // Redirect after 1 second
      setTimeout(() => {
        this.router.navigate([this.backRoute()]);
      }, 1000);
    } catch (err: any) {
      this.error.set(err.message ?? 'Erreur lors de la sauvegarde de la release.');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Check if the version format is valid (e.g., 1, 1.0.0, 1.2.3.4, etc.)
   * @returns true if valid, false otherwise
   */
  isVersionValid = (): boolean => {
    const versionRegex = /^\d+(\.\d+)*$/;
    return versionRegex.test(this.version().trim());
  };
}
