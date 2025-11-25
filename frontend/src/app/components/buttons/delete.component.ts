import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-confirm-delete',
  imports: [CommonModule],
  template: `
    <div class="space-y-3">
      <button (click)="onDeleteClick()" class="btn btn-danger w-full">
        {{ buttonText() }}
      </button>

      <label id="delete_bar_label" class="text-sm text-gray-600 hidden">
        Êtes-vous sûr ? L'action est définitive.
      </label>

      <div id="delete_bar_container" class="w-full hidden mt-2">
        <div
          id="delete_bar_fill"
          class="h-2 w-0 bg-red-500 rounded-full"
          style="transition: width 3s linear;"
        ></div>
      </div>
    </div>
  `,
})
export class ConfirmDeleteComponent {
  buttonText = input<string>('Supprimer');
  onConfirmed = output<void>();

  // Local state
  private animationInProgress = false;
  private canDelete: boolean = false;
  private deleteTimer?: number;

  /**
   * Handle first click on delete button
   */
  onDeleteClick() {
    if (!this.canDelete) {
      this.startConfirmationAnimation();
      return;
    }

    // Send signal to parent
    this.onConfirmed.emit();
    this.resetAnimation();
  }

  /**
   * Start confirmation animation which lasts 3 seconds
   */
  private startConfirmationAnimation() {
    if (this.animationInProgress) return;

    const container = document.getElementById('delete_bar_container') as HTMLDivElement | null;
    const fill = document.getElementById('delete_bar_fill') as HTMLDivElement | null;
    const bar_label = document.getElementById('delete_bar_label') as HTMLLabelElement | null;
    const delete_button = document.querySelector('.btn-danger') as HTMLButtonElement | null;

    if (!container || !fill || !bar_label) return;

    // Prepare animation
    container.classList.remove('hidden');
    bar_label.classList.remove('hidden');
    fill.style.transition = 'none';
    fill.style.width = '0%';

    // Force reflow
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    fill.offsetWidth;

    // Start animation (3s)
    fill.style.transition = 'width 3s linear';
    fill.style.width = '100%';

    // Disable button
    delete_button?.setAttribute('disabled', 'true');
    delete_button?.classList.add('btn-disabled');

    this.animationInProgress = true;
    this.canDelete = false;

    // End of animation
    this.deleteTimer = window.setTimeout(() => {
      this.animationInProgress = false;
      this.canDelete = true;
      delete_button?.removeAttribute('disabled');
      delete_button?.classList.remove('btn-disabled');
      bar_label.textContent = 'Cliquez à nouveau pour confirmer';
    }, 3000);
  }

  /**
   * Reset animation
   */
  private resetAnimation() {
    const container = document.getElementById('delete_bar_container') as HTMLDivElement | null;
    const fill = document.getElementById('delete_bar_fill') as HTMLDivElement | null;
    const bar_label = document.getElementById('delete_bar_label') as HTMLLabelElement | null;

    if (this.deleteTimer) {
      clearTimeout(this.deleteTimer);
      this.deleteTimer = undefined;
    }

    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '0%';
    }
    container?.classList.add('hidden');
    bar_label?.classList.add('hidden');

    this.canDelete = false;
    this.animationInProgress = false;
  }

  /**
   * Cleanup on destroy
   */
  ngOnDestroy() {
    if (this.deleteTimer) {
      clearTimeout(this.deleteTimer);
    }
  }
}
