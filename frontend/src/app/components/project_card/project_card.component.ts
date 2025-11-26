import { Component, inject, Input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { Project } from '../../services/project.service';

@Component({
  standalone: true,
  selector: 'app-project-card',
  imports: [CommonModule],
  template: `
    <div
      role="button"
      (click)="handleProjectClick()"
      class="min-h-80 bg-gray-50 border-2 border border-gray-300 rounded-lg p-2 pt-4 pl-4 flex flex-col hover:border-gray-400 hover:bg-white cursor-pointer shadow-lg hover:shadow-xl"
    >
      <div class="flex justify-between items-center">
        <h4 class="text-xl font-bold break-all min-h-20">{{ project?.name }}</h4>
        <div>
          @if (isOwner()) {
            <h4 class="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">Propriétaire</h4>
          } @else {
            <h4 class="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full">Membre</h4>
          }
          <h4
            class=" py-1 my-2 bg-blue-100 text-blue-800 text-sm text-center rounded-full"
            [class.bg-green-100]="project?.status === 'active'"
            [class.text-green-800]="project?.status === 'active'"
            [class.bg-yellow-100]="project?.status === 'on_hold'"
            [class.text-yellow-800]="project?.status === 'on_hold'"
            [class.bg-red-100]="project?.status === 'archived'"
            [class.text-red-800]="project?.status === 'archived'"
          >
            {{
              project?.status === 'active'
                ? 'Actif'
                : project?.status === 'on_hold'
                  ? 'En attente'
                  : project?.status === 'archived'
                    ? 'Archivé'
                    : 'Statut inconnu'
            }}
          </h4>
        </div>
      </div>
      <h5
        class="my-4 text-justify text-gray-700 break-all overflow-hidden min-h-40"
        [class.max-h-40]="!isExpanded"
      >
        {{ project?.description || 'Aucune description disponible.' }}
      </h5>
      <div class="flex gap-8 justify-center items-center">
        <button
          (click)="toggleDescription($event)"
          class="btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400 cursor-pointer active:scale-95"
        >
          {{ isExpanded ? 'Voir moins' : 'Voir plus' }}
        </button>
      </div>
    </div>
  `,
})
export class ProjectCardComponent {
  @Input() project?: Project;
  isExpanded: boolean = false;

  auth = inject(AuthService);
  private router = inject(Router);

  /** Check if current user is the project owner */
  isOwner(): boolean {
    const ownerId =
      typeof this.project?.owner === 'string' ? this.project.owner : this.project?.owner?._id;
    const currentUserId = this.auth.currentUser?._id;
    return !!ownerId && !!currentUserId && ownerId === currentUserId;
  } /** Handle user logout. */
  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  /** Handle click on the project card. */
  handleProjectClick() {
    if (this.project?._id || this.project?.id) {
      const projectId = this.project._id || this.project.id;
      this.router.navigate(['/project', projectId]);
    }
  }

  /** Toggle the description expansion state. */
  toggleDescription(event: Event) {
    event.stopPropagation();
    this.isExpanded = !this.isExpanded;
  }
}
