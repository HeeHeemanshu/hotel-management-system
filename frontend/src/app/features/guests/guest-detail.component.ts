import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Guest, Reservation } from '../../core/models';
import { GuestService } from '../../core/services/guest.service';
import { ReservationService } from '../../core/services/reservation.service';
import { ApiError } from '../../core/api-error';
import { DataTableComponent, TableColumn } from '../../shared/data-table.component';
import { formatDate, money } from '../../core/format';

@Component({
  selector: 'app-guest-detail',
  imports: [RouterLink, DataTableComponent],
  templateUrl: './guest-detail.component.html',
})
export class GuestDetailComponent implements OnInit {
  private readonly service = inject(GuestService);
  private readonly reservationService = inject(ReservationService);
  private readonly route = inject(ActivatedRoute);

  protected readonly guest = signal<Guest | null>(null);
  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly error = signal('');
  protected readonly money = money;

  protected readonly columns: TableColumn[] = [
    { key: 'reservationNumber', label: 'Reservation' },
    { key: 'roomNumber', label: 'Room' },
    { key: 'checkInDate', label: 'Check-in', cell: (r: Reservation) => formatDate(r.checkInDate) },
    { key: 'checkOutDate', label: 'Check-out', cell: (r: Reservation) => formatDate(r.checkOutDate) },
    { key: 'bookingStatus', label: 'Status' },
    { key: 'totalAmount', label: 'Total', cell: (r: Reservation) => money(r.totalAmount), align: 'end' },
  ];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.get(id).subscribe({
      next: (guest) => this.guest.set(guest),
      error: (err: ApiError) => this.error.set(err.message),
    });
    this.reservationService.list().subscribe({
      next: (rows) => this.reservations.set(rows.filter((r) => r.guestId === id)),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }
}
