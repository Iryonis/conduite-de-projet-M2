import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReleaseService, type Release } from '../../services/release.service';
import { ProjectService, type Project } from '../../services/project.service';
import { ReleaseCardComponent } from '../../components/release-card/release-card.component';
import { GoBackComponent } from '../../components/buttons/go_back.component';

const LOADING_DELAY = 300;

/**
 * Component to display all releases for a project
 */
@Component({
  selector: 'app-release-list',
  standalone: true,
  imports: [CommonModule, ReleaseCardComponent, GoBackComponent, RouterLink],
  template: `
    <div class="min-h-screen bg-gray-50 p-6">
      <div class="max-w-5xl mx-auto">
        <!-- Header -->
        <div class="flex items-center justify-between ">
          <div class="flex items-center gap-4">
            <app-go-back [route]="backRoute()"></app-go-back>
            <h1 class="text-3xl font-bold text-gray-900">Releases</h1>
          </div>
          <button class="btn btn-ghost group" (click)="createRelease()">
            <svg
              class="size-6 mr-2 group-hover:rotate-90 transition-transform duration-200"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 4v16m8-8H4"
                aria-hidden="true"
              />
            </svg>
            Nouvelle release
          </button>
        </div>
        @if (project()) {
          <a
            [routerLink]="backRoute()"
            class="flex items-center gap-2 text-gray-600 mb-6 hover:text-blue-600"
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

        <!-- Error -->
        @if (error()) {
          <div class="card bg-red-50 border border-red-200 text-red-700 mb-6">
            {{ error() }}
          </div>
        }

        <!-- Loading -->
        @if (loadingDelayed()) {
          <div class="flex justify-center items-center py-12">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        }

        <!-- Releases list -->
        @if (!loading() && releases().length > 0 && project()) {
          <div class="space-y-4">
            @for (release of releases(); track $index) {
              <app-release-card
                [release]="release"
                [project]="project()!"
                (onDeleted)="handleReleaseDeleted($event)"
              />
            }
          </div>
        }

        <!-- Empty state -->
        @if (!loading() && releases().length === 0 && !error()) {
          <div class="card text-center py-12">
            <svg
              class="w-16 h-16 text-gray-400 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
              />
            </svg>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">Aucune release</h3>
            <p class="text-gray-600 mb-4">Créez votre première release pour ce projet.</p>
            <button class="btn btn-ghost group" (click)="createRelease()">
              <svg
                class="size-6 mr-2 group-hover:rotate-90 transition-transform duration-200"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Créer une release
            </button>
          </div>
        }
      </div>
    </div>
  `,
})
export class ReleaseListComponent implements OnInit {
  private releaseService = inject(ReleaseService);
  private projectService = inject(ProjectService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  projectId = signal<string>('');
  project = signal<Project | null>(null);
  releases = signal<Release[]>([]);
  loading = signal(false);
  loadingDelayed = signal(false);
  error = signal<string | null>(null);
  backRoute = signal<string>('/');

  private loadingTimeout?: number;

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('projectId');
    if (!id) {
      this.error.set('Project ID not found.');
      return;
    }

    this.projectId.set(id);
    await this.loadProject();
    await this.loadReleases();
  }

  /**
   * Load the project details
   */
  private async loadProject(): Promise<void> {
    try {
      const project = await this.projectService.getProjectById(this.projectId());
      this.project.set(project);
      this.backRoute.set(`/project/${this.projectId()}`);
    } catch (err: any) {
      console.error('Error loading project:', err);
    }
  }

  /**
   * Load all releases for the project
   */
  private async loadReleases(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    this.loadingTimeout = window.setTimeout(() => {
      this.loadingDelayed.set(true);
    }, LOADING_DELAY);

    try {
      const releases = await this.releaseService.getReleasesByProject(this.projectId());
      this.releases.set(releases);
    } catch (err: any) {
      this.error.set(err.message ?? 'Erreur lors du chargement des releases.');
    } finally {
      clearTimeout(this.loadingTimeout);
      this.loading.set(false);
      this.loadingDelayed.set(false);
    }
  }

  /**
   * Handle release deletion from child component
   * @param releaseId - The ID of the deleted release
   */
  handleReleaseDeleted(releaseId: string): void {
    this.releases.update((releases) => releases.filter((r) => (r._id ?? r.id) !== releaseId));
  }

  /**
   * Navigate to create release form
   */
  createRelease(): void {
    this.router.navigate(['/project', this.projectId(), 'releases', 'new']);
  }
}
