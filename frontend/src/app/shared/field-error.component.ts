import { Component, input } from '@angular/core';
import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Renders the first applicable validation message for a form control. */
@Component({
  selector: 'app-field-error',
  template: `
    @if (message()) {
      <div class="field-error">{{ message() }}</div>
    }
  `,
})
export class FieldErrorComponent {
  readonly control = input<AbstractControl | null>(null);
  readonly label = input('This field');
  readonly patternMessage = input('Invalid format');

  /** Called from the template so it re-evaluates when the control is touched. */
  protected message(): string {
    const control = this.control();
    if (!control || !control.errors || !control.touched) {
      return '';
    }
    return this.describe(control.errors);
  }

  private describe(errors: ValidationErrors): string {
    const label = this.label();
    if (errors['server']) {
      return String(errors['server']);
    }
    if (errors['required']) {
      return `${label} is required`;
    }
    if (errors['email']) {
      return 'Enter a valid email address';
    }
    if (errors['minlength']) {
      return `${label} must be at least ${errors['minlength'].requiredLength} characters`;
    }
    if (errors['maxlength']) {
      return `${label} must be at most ${errors['maxlength'].requiredLength} characters`;
    }
    if (errors['pattern']) {
      return this.patternMessage();
    }
    if (errors['min']) {
      return `${label} must be at least ${errors['min'].min}`;
    }
    if (errors['max']) {
      return `${label} must be at most ${errors['max'].max}`;
    }
    if (errors['dateOrder']) {
      return String(errors['dateOrder']);
    }
    if (errors['occupancy']) {
      return String(errors['occupancy']);
    }
    return '';
  }
}
