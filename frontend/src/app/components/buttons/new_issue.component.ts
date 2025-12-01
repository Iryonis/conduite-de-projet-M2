import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-new-issue',
  imports: [CommonModule],
  template: `
    <button (click)="createIssue()" class="btn btn-primary group w-full">
      <svg
        class="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-200"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
      </svg>
      {{ text() || 'Nouvelle issue' }}
    </button>
  `,
})
export class NewIssueComponent {
  projectId = input<string>('');
  text = input<string>('');
  private router = inject(Router);

  /**
   * Navigate to the new issue creation page for the current project
   */
  createIssue() {
    this.router.navigate(['/project', this.projectId(), 'issues', 'new']);
  }
}
