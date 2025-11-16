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
      class="min-h-50 border-2 border border-gray-300 rounded-lg p-6 flex flex-col  hover:border-gray-400 cursor-pointer"
    >
      <div class="flex justify-between items-center">
        <h4 class="text-lg underline">{{ project?.name }}</h4>
        @if (this.project?.owner?._id === this.auth.currentUser?._id) {
          <h4 class="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">Propriétaire</h4>
        } @else {
          <h4 class="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full">Membre</h4>
        }
      </div>
      <h5
        class="my-4 text-justify text-gray-700 overflow-hidden min-h-40"
        [class.max-h-40]="!isExpanded"
      >
        {{ project?.description }}
      </h5>
      <div class="flex gap-8 justify-center items-center">
        <button
          (click)="toggleDescription()"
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

  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  handleProjectClick() {
    if (this.project?._id || this.project?.id) {
      const projectId = this.project._id || this.project.id;
      this.router.navigate(['/project', projectId]);
    }
  }

  toggleDescription() {
    this.isExpanded = !this.isExpanded;
  }
}
