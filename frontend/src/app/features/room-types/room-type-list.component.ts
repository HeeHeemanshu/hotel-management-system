import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { RoomType } from '../../core/models';
import { RoomTypeService } from '../../core/services/room-type.service';
import { ApiError } from '../../core/api-error';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { money } from '../../core/format';

@Component({
  selector: 'app-room-type-list',
  imports: [RouterLink, ReactiveFormsModule, DataTableComponent, ConfirmDialogComponent],
  templateUrl: './room-type-list.component.html',
})
export class RoomTypeListComponent implements OnInit {
  private readonly service = inject(RoomTypeService);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly items = signal<RoomType[]>([]);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly loading = signal(false);
  protected readonly search = new FormControl('', { nonNullable: true });

  protected readonly columns: TableColumn[] = [
    { key: 'typeName', label: 'Room type' },
    { key: 'description', label: 'Description', cell: (r: RoomType) => r.description ?? '—' },
    { key: 'baseRate', label: 'Base rate', cell: (r: RoomType) => money(r.baseRate), align: 'end' },
    { key: 'maxOccupancy', label: 'Max guests', cell: (r: RoomType) => String(r.maxOccupancy), align: 'end' },
    { key: 'roomCount', label: 'Rooms', cell: (r: RoomType) => String(r.roomCount), align: 'end' },
  ];

  ngOnInit(): void {
    this.load();
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term) => this.load(term));
  }

  protected load(term = this.search.value): void {
    this.loading.set(true);
    this.error.set('');
    this.service.list(term || undefined).subscribe({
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

  protected async remove(item: RoomType): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Delete room type',
      message: `Delete "${item.typeName}"? This only works when no rooms use this type.`,
      confirmLabel: 'Delete',
    });
    if (!confirmed) {
      return;
    }
    this.error.set('');
    this.notice.set('');
    this.service.remove(item.roomTypeId).subscribe({
      next: () => {
        this.notice.set(`Room type "${item.typeName}" deleted.`);
        this.load();
      },
      error: (err: ApiError) => this.error.set(err.message),
    });
  }
}
