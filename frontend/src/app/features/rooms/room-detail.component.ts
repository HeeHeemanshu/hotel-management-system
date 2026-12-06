import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ROOM_STATUSES, HousekeepingTask, Room, RoomStatus } from '../../core/models';
import { RoomService } from '../../core/services/room.service';
import { HousekeepingService } from '../../core/services/housekeeping.service';
import { ApiError } from '../../core/api-error';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { formatDate, money, titleCase } from '../../core/format';

@Component({
  selector: 'app-room-detail',
  imports: [RouterLink, StatusBadgeComponent, ConfirmDialogComponent, DataTableComponent],
  templateUrl: './room-detail.component.html',
})
export class RoomDetailComponent implements OnInit {
  private readonly service = inject(RoomService);
  private readonly housekeeping = inject(HousekeepingService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly room = signal<Room | null>(null);
  protected readonly tasks = signal<HousekeepingTask[]>([]);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly statuses = ROOM_STATUSES;
  protected readonly titleCase = titleCase;
  protected readonly money = money;

  protected readonly columns: TableColumn[] = [
    { key: 'taskDate', label: 'Date', cell: (t: HousekeepingTask) => formatDate(t.taskDate) },
    { key: 'taskType', label: 'Type', cell: (t: HousekeepingTask) => titleCase(t.taskType) },
    { key: 'assignedTo', label: 'Assigned to', cell: (t: HousekeepingTask) => t.assignedTo ?? '—' },
    { key: 'taskStatus', label: 'Status' },
  ];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
    this.housekeeping.list().subscribe({
      next: (tasks) => this.tasks.set(tasks.filter((task) => task.roomId === id)),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected load(id: number): void {
    this.service.get(id).subscribe({
      next: (room) => this.room.set(room),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected setStatus(status: RoomStatus): void {
    const room = this.room();
    if (!room) {
      return;
    }
    this.error.set('');
    this.notice.set('');
    this.service.setStatus(room.roomId, status).subscribe({
      next: (updated) => {
        this.room.set(updated);
        this.notice.set(`Room ${updated.roomNumber} is now ${titleCase(updated.roomStatus)}.`);
      },
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected async deactivate(): Promise<void> {
    const room = this.room();
    if (!room) {
      return;
    }
    const confirmed = await this.dialog().open({
      title: 'Deactivate room',
      message: `Room ${room.roomNumber} will no longer be sellable. History is kept.`,
      confirmLabel: 'Deactivate',
    });
    if (!confirmed) {
      return;
    }
    this.service.deactivate(room.roomId).subscribe({
      next: () => this.router.navigate(['/rooms']),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }
}
