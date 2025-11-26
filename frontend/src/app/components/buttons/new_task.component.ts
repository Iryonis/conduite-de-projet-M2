import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-new-task',
  imports: [CommonModule],
  template: `
    <button
      (click)="createTask()"
      class="btn  group w-full"
      [disabled]="disabled()"
      [ngClass]="{
        'btn-disabled': disabled(),
        'btn-green': !disabled(),
      }"
    >
      <svg
        class="w-5 h-5 mr-2 transition-transform duration-200"
        [class.group-hover:rotate-90]="!disabled()"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
      </svg>
      {{ text() || 'Nouvelle tâche' }}
    </button>
  `,
})
export class NewTaskComponent {
  projectId = input<string>('');
  text = input<string>('');
  issueId = input<string>('');
  disabled = input<boolean>(false);
  private router = inject(Router);

  /**
   * Navigate to the new task creation page.
   * @returns void
   */
  createTask() {
    if (this.issueId()) {
      this.router.navigate([
        '/project',
        this.projectId(),
        'issues',
        this.issueId(),
        'tasks',
        'new',
      ]);
      return;
    }
    this.router.navigate(['/project', this.projectId(), 'tasks', 'new']);
  }
}
