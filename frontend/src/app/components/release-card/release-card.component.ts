import { Component, input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ConfirmDeleteComponent } from '../buttons/delete.component';
import { ReleaseService, type Release } from '../../services/release.service';
import type { Project } from '../../services/project.service';

/**
 * Component to display a release card with full details
 */
@Component({
  selector: 'app-release-card',
  standalone: true,
  imports: [CommonModule, ConfirmDeleteComponent],
  template: `
    <div class="card mb-10">
      <!-- Header -->
      <div class="flex items-start justify-between mb-6">
        <div class="flex-1">
          <div class="flex items-center gap-3 mb-2">
            <span
              class="inline-flex items-center px-3 py-1 text-sm font-semibold text-purple-700 bg-purple-100 rounded-full"
            >
              {{ release().version }}
            </span>
            <h3 class="text-xl font-bold text-gray-900">
              {{ release().title }}
            </h3>
          </div>

          <div class="flex items-center gap-4 text-sm text-gray-600">
            <div class="flex items-center gap-2">
              <div
                class="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold"
                [style.background-color]="
                  colorFromId(release().createdBy._id || release().createdBy.id || '')
                "
              >
                {{ getInitials(release().createdBy.name) }}
              </div>
              <div>
                <div class="font-medium">{{ release().createdBy.name }}</div>
                <span>{{ release().createdBy.email }} </span>
              </div>
            </div>
          </div>
        </div>

        @if (canEdit()) {
          <div class="flex items-center gap-2">
            <button class="btn btn-purple" (click)="editRelease()">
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
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              Modifier la release
            </button>
            <app-confirm-delete
              buttonText="Supprimer la release"
              id="{{ release()._id || release().id }}"
            />
          </div>
        }
      </div>

      <!-- Description -->
      @if (release().description) {
        <div class="mb-6">
          <h4 class="text-lg font-semibold text-gray-900 mb-2">Description</h4>
          <p class="text-gray-700 whitespace-pre-wrap">{{ release().description }}</p>
        </div>
      }

      <!-- URL -->
      @if (release().url) {
        <div class="mb-6">
          <h4 class="text-lg font-semibold text-gray-900 mb-2">URL de la release</h4>
          <a
            [href]="release().url"
            target="_blank"
            rel="noopener noreferrer"
            class="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-2"
          >
            {{ release().url }}
            <svg
              class="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              />
            </svg>
          </a>
        </div>
      }

      <!-- Metadata -->
      <div class="border-t border-gray-300 pt-4 text-sm text-gray-600">
        <div class="flex flex-row justify-between gap-4">
          @if (release().createdAt) {
            <div>
              <span class="font-medium">Créée le : </span>
              {{ formatDate(release().createdAt!) }}
            </div>
          }
          @if (release().updatedAt && release().updatedAt !== release().createdAt) {
            <div>
              <span class="font-medium">Modifiée le :</span>
              {{ formatDate(release().updatedAt!) }}
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ReleaseCardComponent {
  private authService = inject(AuthService);
  private releaseService = inject(ReleaseService);
  private router = inject(Router);

  release = input.required<Release>();
  project = input.required<Project>();

  /**
   * Check if current user can edit this release
   */
  canEdit(): boolean {
    const currentUser = this.authService.currentUser;
    if (!currentUser) {
      return false;
    }

    const userId = currentUser._id || currentUser.id;
    const creatorId = this.release().createdBy._id || this.release().createdBy.id;
    const ownerId = this.project().owner?._id;

    return userId === creatorId || userId === ownerId;
  }

  /**
   * Navigate to edit form
   */
  editRelease(): void {
    const releaseId = this.release()._id ?? this.release().id;
    const projectId = this.release().project._id || this.release().project.id || '';

    if (releaseId && projectId) {
      this.router.navigate(['/project', projectId, 'releases', releaseId, 'edit']);
    }
  }

  // /**
  //  * Delete the release
  //  */
  // async deleteRelease(): Promise<void> {
  //   const releaseId = this.release()._id ?? this.release().id;
  //   if (!releaseId) return;

  //   try {
  //     await this.releaseService.deleteRelease(releaseId);

  //     let projectId = '';
  //     if (typeof this.release().project === 'string') {
  //       projectId = this.release().project;
  //     } else {
  //       projectId = this.release().project._id || this.release().project.id || '';
  //     }

  //     // Reload the page to refresh the list
  //     window.location.reload();
  //   } catch (err: any) {
  //     console.error('Erreur lors de la suppression:', err);
  //   }
  // }

  /**
   * Get initials from name
   * @param name - The name
   * @returns Initials (max 2 characters)
   */
  getInitials(name: string): string {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  /**
   * Generate a color from ID
   * @param id - The user ID
   * @returns Color hex string
   */
  colorFromId(id: string): string {
    const colors = [
      '#EF4444',
      '#F59E0B',
      '#10B981',
      '#3B82F6',
      '#6366F1',
      '#8B5CF6',
      '#EC4899',
      '#14B8A6',
    ];
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  /**
   * Format date to French locale
   * @param dateString - The date string
   * @returns Formatted date
   */
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  }
}
