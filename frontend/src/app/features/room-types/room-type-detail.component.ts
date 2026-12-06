import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RoomType, Room } from '../../core/models';
import { RoomTypeService } from '../../core/services/room-type.service';
import { RoomService } from '../../core/services/room.service';
import { ApiError } from '../../core/api-error';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { money } from '../../core/format';

@Component({
  selector: 'app-room-type-detail',
  imports: [RouterLink, ConfirmDialogComponent, DataTableComponent],
  templateUrl: './room-type-detail.component.html',
})
export class RoomTypeDetailComponent implements OnInit {
  private readonly service = inject(RoomTypeService);
  private readonly roomService = inject(RoomService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly roomType = signal<RoomType | null>(null);
  protected readonly rooms = signal<Room[]>([]);
  protected readonly error = signal('');
  protected readonly money = money;

  protected readonly columns: TableColumn[] = [
    { key: 'roomNumber', label: 'Room' },
    { key: 'floor', label: 'Floor', cell: (r: Room) => String(r.floor) },
    { key: 'roomStatus', label: 'Status' },
    { key: 'active', label: 'Active', cell: (r: Room) => (r.active ? 'Yes' : 'No') },
  ];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.get(id).subscribe({
      next: (type) => this.roomType.set(type),
      error: (err: ApiError) => this.error.set(err.message),
    });
    this.roomService.list().subscribe({
      next: (rooms) => this.rooms.set(rooms.filter((room) => room.roomTypeId === id)),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected async remove(): Promise<void> {
    const type = this.roomType();
    if (!type) {
      return;
    }
    const confirmed = await this.dialog().open({
      title: 'Delete room type',
      message: `Delete "${type.typeName}"? Room types in use by rooms cannot be deleted.`,
      confirmLabel: 'Delete',
    });
    if (!confirmed) {
      return;
    }
    this.service.remove(type.roomTypeId).subscribe({
      next: () => this.router.navigate(['/room-types']),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }
}
