import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { BOOKING_STATUSES, BookingStatus, Reservation } from '../../core/models';
import { ReservationService } from '../../core/services/reservation.service';
import { ApiError } from '../../core/api-error';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { formatDate, money, titleCase } from '../../core/format';

@Component({
  selector: 'app-reservation-list',
  imports: [RouterLink, ReactiveFormsModule, DataTableComponent, ConfirmDialogComponent],
  templateUrl: './reservation-list.component.html',
})
export class ReservationListComponent implements OnInit {
  private readonly service = inject(ReservationService);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly items = signal<Reservation[]>([]);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly loading = signal(false);
  protected readonly busyId = signal<number | null>(null);
  protected readonly statuses = BOOKING_STATUSES;
  protected readonly titleCase = titleCase;
  protected readonly money = money;

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly status = new FormControl<BookingStatus | ''>('', { nonNullable: true });

  protected readonly columns: TableColumn[] = [
    { key: 'reservationNumber', label: 'Reservation' },
    { key: 'guestName', label: 'Guest' },
    { key: 'roomNumber', label: 'Room' },
    { key: 'stay', label: 'Stay', cell: (r: Reservation) => `${formatDate(r.checkInDate)} → ${formatDate(r.checkOutDate)}` },
    { key: 'guestCount', label: 'Guests', cell: (r: Reservation) => String(r.guestCount), align: 'end' },
    { key: 'bookingStatus', label: 'Status' },
    { key: 'totalAmount', label: 'Total', cell: (r: Reservation) => money(r.totalAmount), align: 'end' },
  ];

  ngOnInit(): void {
    this.load();
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term) => this.load(term));
  }

  protected filtered(): Reservation[] {
    const status = this.status.value;
    return status ? this.items().filter((r) => r.bookingStatus === status) : this.items();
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

  protected async checkIn(reservation: Reservation): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Check in guest',
      message: `Check in ${reservation.guestName} to room ${reservation.roomNumber}? The room becomes occupied.`,
      confirmLabel: 'Check in',
      danger: false,
    });
    if (!confirmed) {
      return;
    }
    this.runAction(reservation, this.service.checkIn(reservation.reservationId), 'Guest checked in.');
  }

  protected async checkOut(reservation: Reservation): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Check out guest',
      message: `Check out ${reservation.guestName}? Room ${reservation.roomNumber} will move to cleaning and a task is created.`,
      confirmLabel: 'Check out',
      danger: false,
    });
    if (!confirmed) {
      return;
    }
    this.runAction(reservation, this.service.checkOut(reservation.reservationId), 'Guest checked out.');
  }

  protected async cancel(reservation: Reservation): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Cancel reservation',
      message: `Cancel ${reservation.reservationNumber} for ${reservation.guestName}? The room is released.`,
      confirmLabel: 'Cancel reservation',
    });
    if (!confirmed) {
      return;
    }
    this.runAction(reservation, this.service.cancel(reservation.reservationId), 'Reservation cancelled.');
  }

  private runAction(
    reservation: Reservation,
    request: ReturnType<ReservationService['checkIn']>,
    message: string,
  ): void {
    this.busyId.set(reservation.reservationId);
    this.error.set('');
    this.notice.set('');
    request.subscribe({
      next: () => {
        this.busyId.set(null);
        this.notice.set(`${message} (${reservation.reservationNumber})`);
        this.load();
      },
      error: (err: ApiError) => {
        this.busyId.set(null);
        this.error.set(err.message);
      },
    });
  }
}
