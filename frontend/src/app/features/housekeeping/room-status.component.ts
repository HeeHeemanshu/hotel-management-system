import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ROOM_STATUSES, Room, RoomStatus } from '../../core/models';
import { RoomService } from '../../core/services/room.service';
import { HousekeepingService } from '../../core/services/housekeeping.service';
import { ApiError } from '../../core/api-error';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { titleCase } from '../../core/format';

@Component({
  selector: 'app-room-status',
  imports: [RouterLink, StatusBadgeComponent],
  templateUrl: './room-status.component.html',
})
export class RoomStatusComponent implements OnInit {
  private readonly roomService = inject(RoomService);
  private readonly housekeeping = inject(HousekeepingService);

  protected readonly rooms = signal<Room[]>([]);
  protected readonly openTasks = signal<Record<number, number>>({});
  protected readonly error = signal('');
  protected readonly statuses = ROOM_STATUSES;
  protected readonly titleCase = titleCase;

  protected readonly groups = computed(() =>
    this.statuses.map((status) => ({
      status,
      rooms: this.rooms().filter((room) => room.roomStatus === status),
    })),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.roomService.list({ activeOnly: true }).subscribe({
      next: (rooms) => this.rooms.set(rooms),
      error: (err: ApiError) => this.error.set(err.message),
    });
    this.housekeeping.list().subscribe({
      next: (tasks) => {
        const counts: Record<number, number> = {};
        for (const task of tasks) {
          if (task.taskStatus !== 'COMPLETED') {
            counts[task.roomId] = (counts[task.roomId] ?? 0) + 1;
          }
        }
        this.openTasks.set(counts);
      },
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected openTaskCount(room: Room): number {
    return this.openTasks()[room.roomId] ?? 0;
  }

  protected statusClass(status: RoomStatus): string {
    return status.toLowerCase().replace(/_/g, '-');
  }
}
