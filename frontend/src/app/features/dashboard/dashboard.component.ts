import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { ReservationService } from '../../core/services/reservation.service';
import { DashboardSummary, Reservation } from '../../core/models';
import { ApiError } from '../../core/api-error';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { formatDate, money } from '../../core/format';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DataTableComponent, ConfirmDialogComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly reservationService = inject(ReservationService);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly busyId = signal<number | null>(null);

  protected readonly arrivalColumns: TableColumn[] = [
    { key: 'reservationNumber', label: 'Reservation' },
    { key: 'guestName', label: 'Guest' },
    { key: 'roomNumber', label: 'Room' },
    { key: 'checkInDate', label: 'Arrival', cell: (r: Reservation) => formatDate(r.checkInDate) },
    { key: 'nights', label: 'Nights', cell: (r: Reservation) => String(r.nights) },
    { key: 'totalAmount', label: 'Total', cell: (r: Reservation) => money(r.totalAmount), align: 'end' },
  ];

  protected readonly departureColumns: TableColumn[] = [
    { key: 'reservationNumber', label: 'Reservation' },
    { key: 'guestName', label: 'Guest' },
    { key: 'roomNumber', label: 'Room' },
    { key: 'checkOutDate', label: 'Departure', cell: (r: Reservation) => formatDate(r.checkOutDate) },
    { key: 'guestCount', label: 'Guests', cell: (r: Reservation) => String(r.guestCount) },
    { key: 'totalAmount', label: 'Total', cell: (r: Reservation) => money(r.totalAmount), align: 'end' },
  ];

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.dashboardService.summary().subscribe({
      next: (summary) => this.summary.set(summary),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected async checkIn(reservation: Reservation): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Check in guest',
      message: `Check in ${reservation.guestName} to room ${reservation.roomNumber}?`,
      confirmLabel: 'Check in',
      danger: false,
    });
    if (!confirmed) {
      return;
    }
    this.busyId.set(reservation.reservationId);
    this.reservationService.checkIn(reservation.reservationId).subscribe({
      next: () => {
        this.notice.set(`${reservation.guestName} checked in to room ${reservation.roomNumber}.`);
        this.busyId.set(null);
        this.load();
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.busyId.set(null);
      },
    });
  }

  protected async checkOut(reservation: Reservation): Promise<void> {
    const confirmed = await this.dialog().open({
      title: 'Check out guest',
      message: `Check out ${reservation.guestName} from room ${reservation.roomNumber}? The room will move to cleaning.`,
      confirmLabel: 'Check out',
      danger: false,
    });
    if (!confirmed) {
      return;
    }
    this.busyId.set(reservation.reservationId);
    this.reservationService.checkOut(reservation.reservationId).subscribe({
      next: () => {
        this.notice.set(
          `Room ${reservation.roomNumber} is now in cleaning and a housekeeping task was created.`,
        );
        this.busyId.set(null);
        this.load();
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.busyId.set(null);
      },
    });
  }
}
