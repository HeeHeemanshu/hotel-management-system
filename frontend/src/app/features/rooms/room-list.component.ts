import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ROOM_STATUSES, Room, RoomStatus } from '../../core/models';
import { RoomService } from '../../core/services/room.service';
import { ApiError } from '../../core/api-error';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { money, titleCase } from '../../core/format';

@Component({
  selector: 'app-room-list',
  imports: [RouterLink, ReactiveFormsModule, DataTableComponent, ConfirmDialogComponent],
  templateUrl: './room-list.component.html',
})
export class RoomListComponent implements OnInit {
  private readonly service = inject(RoomService);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly items = signal<Room[]>([]);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly loading = signal(false);
  protected readonly statuses = ROOM_STATUSES;
  protected readonly titleCase = titleCase;

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly status = new FormControl<RoomStatus | ''>('', { nonNullable: true });
  protected readonly activeOnly = new FormControl(false, { nonNullable: true });

  protected readonly columns: TableColumn[] = [
    { key: 'roomNumber', label: 'Room' },
    { key: 'floor', label: 'Floor', cell: (r: Room) => String(r.floor) },
    { key: 'roomTypeName', label: 'Type' },
    { key: 'baseRate', label: 'Rate', cell: (r: Room) => money(r.baseRate), align: 'end' },
    { key: 'maxOccupancy', label: 'Max guests', cell: (r: Room) => String(r.maxOccupancy), align: 'end' },
    { key: 'roomStatus', label: 'Status' },
    { key: 'active', label: 'Sellable', cell: (r: Room) => (r.active ? 'Yes' : 'No') },
  ];

  ngOnInit(): void {
    this.load();
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => this.load());
    this.status.valueChanges.subscribe(() => this.load());
    this.activeOnly.valueChanges.subscribe(() => this.load());
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service
      .list({
        search: this.search.value || undefined,
        status: this.status.value,
        activeOnly: this.activeOnly.value,
      })
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err: ApiError) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  protected async deactivate(room: Room): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Deactivate room',
      message: `Room ${room.roomNumber} will be hidden from sale. Reservations and tasks are kept.`,
      confirmLabel: 'Deactivate',
    });
    if (!confirmed) {
      return;
    }
    this.error.set('');
    this.notice.set('');
    this.service.deactivate(room.roomId).subscribe({
      next: () => {
        this.notice.set(`Room ${room.roomNumber} deactivated.`);
        this.load();
      },
      error: (err: ApiError) => this.error.set(err.message),
    });
  }
}
