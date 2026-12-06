import { Component, signal } from '@angular/core';

interface DialogState {
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
}

/**
 * Reusable confirmation dialog.
 *   const ok = await dialog.open({ title, message, confirmLabel });
 */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (state(); as s) {
      <div class="modal-backdrop-custom" (click)="answer(false)">
        <div class="modal-card" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <h3 class="section-title">{{ s.title }}</h3>
          <p class="muted" style="font-size: 0.9rem">{{ s.message }}</p>
          <div class="d-flex justify-content-end gap-2 mt-4">
            <button type="button" class="btn btn-light border" (click)="answer(false)">Cancel</button>
            <button
              type="button"
              class="btn"
              [class.btn-danger]="s.danger"
              [class.btn-brand]="!s.danger"
              (click)="answer(true)"
            >
              {{ s.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  protected readonly state = signal<DialogState | null>(null);
  private resolver: ((value: boolean) => void) | null = null;

  open(options: Partial<DialogState> & { message: string }): Promise<boolean> {
    this.state.set({
      title: options.title ?? 'Please confirm',
      message: options.message,
      confirmLabel: options.confirmLabel ?? 'Confirm',
      danger: options.danger ?? true,
    });
    return new Promise<boolean>((resolve) => {
      this.resolver = resolve;
    });
  }

  protected answer(result: boolean): void {
    this.state.set(null);
    this.resolver?.(result);
    this.resolver = null;
  }
}
