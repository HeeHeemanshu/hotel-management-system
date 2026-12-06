import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Guest } from '../../core/models';
import { GuestService } from '../../core/services/guest.service';
import { ApiError } from '../../core/api-error';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';

@Component({
  selector: 'app-guest-list',
  imports: [RouterLink, ReactiveFormsModule, DataTableComponent, ConfirmDialogComponent],
  templateUrl: './guest-list.component.html',
})
export class GuestListComponent implements OnInit {
  private readonly service = inject(GuestService);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly items = signal<Guest[]>([]);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly loading = signal(false);
  protected readonly search = new FormControl('', { nonNullable: true });

  protected readonly columns: TableColumn[] = [
    { key: 'guestCode', label: 'Code' },
    { key: 'fullName', label: 'Guest' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email', cell: (g: Guest) => g.email ?? '—' },
    { key: 'identityType', label: 'ID type', cell: (g: Guest) => g.identityType ?? '—' },
    { key: 'reservationCount', label: 'Reservations', cell: (g: Guest) => String(g.reservationCount), align: 'end' },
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

  protected async remove(guest: Guest): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Delete guest',
      message: `Delete ${guest.fullName}? Guests with reservation history cannot be deleted.`,
      confirmLabel: 'Delete',
    });
    if (!confirmed) {
      return;
    }
    this.error.set('');
    this.notice.set('');
    this.service.remove(guest.guestId).subscribe({
      next: () => {
        this.notice.set(`${guest.fullName} deleted.`);
        this.load();
      },
      error: (err: ApiError) => this.error.set(err.message),
    });
  }
}
