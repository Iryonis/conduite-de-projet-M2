import { Component, OnInit, signal, inject, computed } from '@angular/core';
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
            <h1 class="text-3xl font-bold text-gray-900 flex items-center gap-3">
              Releases
              @if (totalReleases() > 0) {
                <span
                  class="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-semibold"
                >
                  {{ totalReleases() }}
                </span>
              }
            </h1>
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
            @for (release of paginatedReleases(); track $index) {
              <app-release-card
                [release]="release"
                [project]="project()!"
                (onDeleted)="handleReleaseDeleted($event)"
              />
            }
          </div>

          <!-- Pagination controls -->
          @if (totalPages() > 1) {
            <div class="flex items-center justify-center gap-2 mt-8">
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

              <!-- Page numbers -->
              <div class="flex items-center gap-1">
                @for (page of pageNumbers(); track page) {
                  @if (page === '...') {
                    <span class="px-3 py-2 text-gray-500">...</span>
                  } @else {
                    <button
                      (click)="goToPage(page)"
                      [class.bg-purple-600]="currentPage() === page"
                      [class.text-white]="currentPage() === page"
                      [class.hover:bg-gray-200]="currentPage() !== page"
                      class="btn btn-ghost px-3 py-2 min-w-[40px]"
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

            <!-- Page info -->
            <div class="text-center text-sm text-gray-600 mt-4">
              Page {{ currentPage() }} sur {{ totalPages() }} ({{ itemsPerPage }} releases affichées
              sur {{ totalReleases() }} au total)
            </div>
          }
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

  // Pagination signals
  currentPage = signal<number>(1);
  itemsPerPage = 5;

  private loadingTimeout?: number;

  /**
   * Computed: Get total number of releases
   */
  totalReleases = computed(() => this.releases().length);

  /**
   * Computed: Get total number of pages
   */
  totalPages = computed(() => Math.ceil(this.totalReleases() / this.itemsPerPage));

  /**
   * Computed: Get releases for the current page
   */
  paginatedReleases = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.releases().slice(start, end);
  });

  /**
   * Computed: Generate page numbers for pagination UI
   * Shows: 1 ... 3 4 5 ... 8 (example with current page = 4)
   */
  pageNumbers = computed(() => {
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
  });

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
