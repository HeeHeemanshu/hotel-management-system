import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import {
  HousekeepingTask,
  Reservation,
  Room,
  TASK_TYPES,
  TASK_STATUSES,
  TaskStatus,
  TaskType,
} from '../../core/models';
import { HousekeepingService } from '../../core/services/housekeeping.service';
import { RoomService } from '../../core/services/room.service';
import { ReservationService } from '../../core/services/reservation.service';
import { ApiError } from '../../core/api-error';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { FieldErrorComponent } from '../../shared/field-error.component';
import { formatDate, titleCase, todayISO } from '../../core/format';

@Component({
  selector: 'app-housekeeping-board',
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialogComponent, StatusBadgeComponent, FieldErrorComponent],
  templateUrl: './housekeeping-board.component.html',
})
export class HousekeepingBoardComponent implements OnInit {
  private readonly service = inject(HousekeepingService);
  private readonly roomService = inject(RoomService);
  private readonly reservationService = inject(ReservationService);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly tasks = signal<HousekeepingTask[]>([]);
  protected readonly rooms = signal<Room[]>([]);
  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly loading = signal(false);
  protected readonly busyId = signal<number | null>(null);
  protected readonly editorOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly saving = signal(false);
  protected readonly taskTypes = TASK_TYPES;
  protected readonly taskStatuses = TASK_STATUSES;
  protected readonly titleCase = titleCase;
  protected readonly formatDate = formatDate;

  protected readonly pending = computed(() =>
    this.tasks().filter((task) => task.taskStatus === 'PENDING'),
  );
  protected readonly inProgress = computed(() =>
    this.tasks().filter((task) => task.taskStatus === 'IN_PROGRESS'),
  );
  protected readonly completed = computed(() =>
    this.tasks().filter((task) => task.taskStatus === 'COMPLETED'),
  );

  protected readonly form = this.fb.nonNullable.group({
    roomId: [0, [Validators.required, Validators.min(1)]],
    reservationId: [0],
    taskDate: [todayISO(), [Validators.required]],
    taskType: ['CLEANING' as TaskType, [Validators.required]],
    assignedTo: ['', [Validators.maxLength(120)]],
    taskStatus: ['PENDING' as TaskStatus, [Validators.required]],
    remarks: ['', [Validators.maxLength(255)]],
  });

  ngOnInit(): void {
    this.load();
    this.roomService.list({ activeOnly: true }).subscribe({
      next: (rooms) => this.rooms.set(rooms),
      error: (err: ApiError) => this.error.set(err.message),
    });
    this.reservationService.list().subscribe({
      next: (rows) => this.reservations.set(rows),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.list().subscribe({
      next: (rows) => {
        this.tasks.set(rows);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  protected openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      roomId: 0,
      reservationId: 0,
      taskDate: todayISO(),
      taskType: 'CLEANING',
      assignedTo: '',
      taskStatus: 'PENDING',
      remarks: '',
    });
    this.editorOpen.set(true);
  }

  protected openEdit(task: HousekeepingTask): void {
    this.editingId.set(task.taskId);
    this.form.reset({
      roomId: task.roomId,
      reservationId: task.reservationId ?? 0,
      taskDate: task.taskDate,
      taskType: task.taskType,
      assignedTo: task.assignedTo ?? '',
      taskStatus: task.taskStatus,
      remarks: task.remarks ?? '',
    });
    this.editorOpen.set(true);
  }

  protected closeEditor(): void {
    this.editorOpen.set(false);
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    const payload = {
      roomId: Number(raw.roomId),
      reservationId: raw.reservationId ? Number(raw.reservationId) : null,
      taskDate: raw.taskDate,
      taskType: raw.taskType,
      assignedTo: raw.assignedTo.trim() || null,
      taskStatus: raw.taskStatus,
      remarks: raw.remarks.trim() || null,
    };
    this.saving.set(true);
    this.error.set('');
    const id = this.editingId();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.editorOpen.set(false);
        this.notice.set(id ? 'Task updated.' : 'Task created.');
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.error.set(err.message);
      },
    });
  }

  protected start(task: HousekeepingTask): void {
    this.run(task, this.service.start(task.taskId), 'Task started.');
  }

  protected complete(task: HousekeepingTask): void {
    this.run(
      task,
      this.service.complete(task.taskId),
      `Task completed. Room ${task.roomNumber} is ready when no other task is open.`,
    );
  }

  protected async remove(task: HousekeepingTask): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Delete task',
      message: `Delete the ${titleCase(task.taskType).toLowerCase()} task for room ${task.roomNumber}?`,
      confirmLabel: 'Delete',
    });
    if (!confirmed) {
      return;
    }
    this.run(task, this.service.remove(task.taskId), 'Task deleted.');
  }

  private run(task: HousekeepingTask, request: Observable<unknown>, message: string): void {
    this.busyId.set(task.taskId);
    this.error.set('');
    this.notice.set('');
    request.subscribe({
      next: () => {
        this.busyId.set(null);
        this.notice.set(message);
        this.load();
      },
      error: (err: ApiError) => {
        this.busyId.set(null);
        this.error.set(err.message);
      },
    });
  }
}
