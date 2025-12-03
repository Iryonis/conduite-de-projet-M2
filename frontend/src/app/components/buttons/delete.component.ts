import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-confirm-delete',
  imports: [CommonModule],
  template: `
    <div>
      <button
        (click)="onDeleteClick()"
        [id]="'delete_button' + this.id"
        class="btn btn-danger w-full"
      >
        {{ buttonText() }}
      </button>

      <div [id]="'delete_bar_container' + this.id" class="hidden w-full mt-2 overflow-hidden">
        <label [id]="'delete_bar_label' + this.id" class="text-sm text-gray-600 block mb-1">
          Êtes-vous sûr ? L'action est définitive.
        </label>
        <div
          [id]="'delete_bar_fill' + this.id"
          class="h-2 bg-red-500 rounded-full"
          style="width: 0%; transition: width 3s linear;"
        ></div>
      </div>
    </div>
  `,
})
export class ConfirmDeleteComponent {
  buttonText = input<string>('Supprimer');
  id = input<string>('');
  onConfirmed = output<void>();

  private animationInProgress = false;
  private canDelete: boolean = false;
  private deleteTimer?: number;

  /**
   * Handle click on the delete button.
   * It starts a confirmation animation on the first click,
   * and emits the onConfirmed event on the second click.
   * @returns void
   */
  onDeleteClick() {
    if (!this.canDelete) {
      this.startConfirmationAnimation();
      return;
    }

    this.onConfirmed.emit();
    this.resetAnimation();
  }

  private startConfirmationAnimation() {
    if (this.animationInProgress) return;

    const container = document.getElementById(
      'delete_bar_container' + this.id,
    ) as HTMLDivElement | null;
    const fill = document.getElementById('delete_bar_fill' + this.id) as HTMLDivElement | null;
    const bar_label = document.getElementById(
      'delete_bar_label' + this.id,
    ) as HTMLLabelElement | null;
    const delete_button = document.getElementById(
      'delete_button' + this.id,
    ) as HTMLButtonElement | null;

    if (!container || !fill || !bar_label) return;

    container.classList.remove('hidden');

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
   * Reset the confirmation animation and state.
   * @returns void
   */
  private resetAnimation() {
    const container = document.getElementById(
      'delete_bar_container' + this.id,
    ) as HTMLDivElement | null;
    const fill = document.getElementById('delete_bar_fill' + this.id) as HTMLDivElement | null;

    if (this.deleteTimer) {
      clearTimeout(this.deleteTimer);
      this.deleteTimer = undefined;
    }

    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '0%';
    }

    if (container) {
      container.classList.add('hidden');
    }

    this.canDelete = false;
    this.animationInProgress = false;
  }

  /**
   * Cleanup on component destruction.
   * @returns void
   */
  ngOnDestroy() {
    if (this.deleteTimer) {
      clearTimeout(this.deleteTimer);
    }
  }
}
