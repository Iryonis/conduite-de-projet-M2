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
      class="min-h-50 border-2 border border-gray-300 rounded-lg p-6 flex flex-col justify-center items-center hover:border-gray-400 cursor-pointer"
    >
      <h4 class="text-lg underline self-start">{{ project?.name }}</h4>
      <h5 class="my-4 text-justify text-gray-700">
        {{ project?.description }}
      </h5>
      <div class="flex gap-8">
        <button
          class="btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400 cursor-pointer active:scale-95"
        >
          Modifier
        </button>

        <button
          class="btn btn-ghost justify-center text-red-500 border-2 border-red-500 hover:bg-red-500 hover:text-white cursor-pointer active:scale-95"
        >
          Supprimer
        </button>
      </div>
    </div>
  `,
})
export class ProjectCardComponent {
  @Input() project?: Project;

  auth = inject(AuthService);
  private router = inject(Router);

  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
