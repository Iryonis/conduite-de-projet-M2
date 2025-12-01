import { Component, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';
import { CommonModule } from '@angular/common';
import { ProjectCardComponent } from '../../components/project_card/project_card.component';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CommonModule, ProjectCardComponent],
  template: `
    <div class="min-h-max bg-gray-50">
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="mb-6 sm:mb-8">
          <div class="flex items-center gap-3 mb-4">
            <svg
              class="w-7 h-7 sm:w-8 sm:h-8 text-blue-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">Dashboard</h1>
          </div>

          <div class="card w-full">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0">
                <h2 class="text-xl sm:text-2xl font-semibold text-gray-900 mb-2 break-words">
                  Bonjour, {{ auth.currentUser?.name || 'Utilisateur' }}
                </h2>
                <div class="flex items-start sm:items-center gap-2 text-gray-600">
                  <svg
                    class="w-4 h-4 mt-0.5 sm:mt-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <p class="text-sm break-words">
                    Email :
                    <span class="break-all">{{ auth.currentUser?.email || 'non défini' }}</span>
                  </p>
                </div>
              </div>

              <div class="sm:shrink-0">
                <button
                  (click)="handleLogout()"
                  class="btn btn-ghost w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer"
                  aria-label="Se déconnecter"
                >
                  <svg
                    class="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Déconnexion</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-between items-center my-4 sm:my-8">
          <h3 class="text-xl sm:text-4xl font-semibold text-gray-900 mb-3 items-center flex gap-3">
            Vos projets
            @if (totalProjects() > 0) {
              <span
                class="px-2 py-1 bg-amber-100 text-amber-800 rounded-full text-sm font-semibold"
              >
                {{ totalProjects() }}
              </span>
            }
          </h3>

          @if (totalProjects() !== 0) {
            <button
              (click)="createProject()"
              class="group btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400 cursor-pointer active:scale-95"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                class="size-6 mr-2 group-hover:rotate-90 transition-transform duration-200"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>

              Créer nouveau projet
            </button>
          }
        </div>

        @if (totalProjects() === 0) {
          <div class="flex justify-center items-center mt-10">
            <button
              (click)="createProject()"
              class="group btn btn-ghost h-80 justify-center border-2 border-gray-300 hover:border-gray-400 cursor-pointer active:scale-95 shadow-lg hover:shadow-xl"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                class="size-6 mr-2 group-hover:rotate-90 transition-transform duration-200"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>

              Créer un
              <span class="ml-1 group-hover:underline"> premier projet</span>
            </button>
          </div>
        } @else {
          <!-- Projects grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            @for (p of paginatedProjects(); track p._id) {
              <app-project-card [project]="p"></app-project-card>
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
                      [class.bg-amber-600]="currentPage() === page"
                      [class.text-white]="currentPage() === page"
                      [class.hover:bg-gray-200]="currentPage() !== page"
                      class="btn btn-ghost px-3 py-2 min-w-[40px]"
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
              Page {{ currentPage() }} sur {{ totalPages() }} ({{ itemsPerPage }} projets affichés
              sur {{ totalProjects() }} au total)
            </div>
          }
        }
      </main>
    </div>
  `,
})
export class DashboardComponent {
  auth = inject(AuthService);
  projectService = inject(ProjectService);
  private router = inject(Router);

  // Page state signals
  allProjects = signal<any[]>([]);
  currentPage = signal<number>(1);
  itemsPerPage = 9;

  // Computed signals
  totalProjects = computed(() => this.allProjects().length);
  totalPages = computed(() => Math.ceil(this.totalProjects() / this.itemsPerPage));

  /**
   * Get the projects for the current page
   */
  paginatedProjects = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.allProjects().slice(start, end);
  });

  /**
   * Generate page numbers for pagination UI
   * Shows: 1 ... 4 5 6 ... 10 (example with current page = 5)
   */
  pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: (number | string)[] = [];

    if (total <= 7) {
      // Show all pages if 7 or less
      for (let i = 1; i <= total; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      if (current > 3) {
        pages.push('...');
      }

      // Show pages around current
      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (current < total - 2) {
        pages.push('...');
      }

      // Always show last page
      pages.push(total);
    }

    return pages;
  });

  async ngOnInit() {
    // Subscribe to projects changes
    this.projectService.getProjects().subscribe((projects) => {
      this.allProjects.set(projects);
    });

    // Load projects initially
    await this.projectService.fetchUserProjects();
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

  /**
   * Navigate to project creation page
   */
  createProject() {
    this.router.navigate(['/project-parameter', 'new']);
  }

  /**
   * Handle user logout
   */
  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
