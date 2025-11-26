import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-go-back',
  imports: [CommonModule],
  template: `
    <button
      type="button"
      class="p-2 rounded-lg transition-color duration-200 cursor-pointer hover:bg-gray-200 w-full"
      [ngClass]="{
        'border-2': isInForm(),
        'border-red-500': isInForm(),
        'rounded-full': isInForm(),
      }"
      (click)="goBack()"
    >
      <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
      </svg>
    </button>
  `,
})
export class GoBackComponent {
  route = input<string>('/');
  isInForm = input<boolean>(false);

  private router = inject(Router);

  /** Navigate to the specified route when the button is clicked. */
  goBack() {
    this.router.navigate([this.route()]);
  }
}
