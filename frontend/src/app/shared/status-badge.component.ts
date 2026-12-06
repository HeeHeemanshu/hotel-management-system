import { Component, computed, input } from '@angular/core';

type BadgeKind = 'room' | 'booking' | 'task' | 'generic';

const LABELS: Record<string, string> = {
  AVAILABLE: 'Available',
  OCCUPIED: 'Occupied',
  CLEANING: 'Cleaning',
  OUT_OF_SERVICE: 'Out of service',
  CONFIRMED: 'Confirmed',
  CHECKED_IN: 'Checked in',
  CHECKED_OUT: 'Checked out',
  CANCELLED: 'Cancelled',
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CLEANING_TASK: 'Cleaning task',
  DEEP_CLEANING: 'Deep cleaning',
  MAINTENANCE: 'Maintenance',
  INSPECTION: 'Inspection',
  TURNDOWN: 'Turndown',
};

const COLORS: Record<string, string> = {
  AVAILABLE: 'badge-green',
  OCCUPIED: 'badge-blue',
  CLEANING: 'badge-amber',
  OUT_OF_SERVICE: 'badge-slate',
  CONFIRMED: 'badge-teal',
  CHECKED_IN: 'badge-blue',
  CHECKED_OUT: 'badge-slate',
  CANCELLED: 'badge-red',
  PENDING: 'badge-amber',
  IN_PROGRESS: 'badge-blue',
  COMPLETED: 'badge-green',
  DEEP_CLEANING: 'badge-teal',
  MAINTENANCE: 'badge-slate',
  INSPECTION: 'badge-blue',
  TURNDOWN: 'badge-teal',
};

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge-status {{ colorClass() }}">{{ label() }}</span>`,
})
export class StatusBadgeComponent {
  readonly value = input.required<string>();
  readonly kind = input<BadgeKind>('generic');

  protected readonly label = computed(() => LABELS[this.value()] ?? this.value());

  protected readonly colorClass = computed(() => COLORS[this.value()] ?? 'badge-slate');
}
