import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Reservation } from '../../core/models';
import { ReservationService } from '../../core/services/reservation.service';
import { ApiError } from '../../core/api-error';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { formatDate, formatDateTime, money } from '../../core/format';

@Component({
  selector: 'app-reservation-detail',
  imports: [RouterLink, StatusBadgeComponent, ConfirmDialogComponent],
  templateUrl: './reservation-detail.component.html',
})
export class ReservationDetailComponent implements OnInit {
  private readonly service = inject(ReservationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required(ConfirmDialogComponent);

  protected readonly reservation = signal<Reservation | null>(null);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected readonly formatDate = formatDate;
  protected readonly formatDateTime = formatDateTime;
  protected readonly money = money;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  protected load(id: number): void {
    this.service.get(id).subscribe({
      next: (reservation) => this.reservation.set(reservation),
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected async checkIn(): Promise<void> {
    const res = this.reservation();
    if (!res) {
      return;
    }
    const confirmed = await this.dialog().open({
      title: 'Check in guest',
      message: `Check in ${res.guestName} to room ${res.roomNumber}?`,
      confirmLabel: 'Check in',
      danger: false,
    });
    if (confirmed) {
      this.run(this.service.checkIn(res.reservationId), 'Guest checked in. Room is now occupied.');
    }
  }

  protected async checkOut(): Promise<void> {
    const res = this.reservation();
    if (!res) {
      return;
    }
    const confirmed = await this.dialog().open({
      title: 'Check out guest',
      message: `Check out ${res.guestName}? Room ${res.roomNumber} moves to cleaning and a task is created.`,
      confirmLabel: 'Check out',
      danger: false,
    });
    if (confirmed) {
      this.run(this.service.checkOut(res.reservationId), 'Guest checked out. Cleaning task created.');
    }
  }

  protected async cancel(): Promise<void> {
    const res = this.reservation();
    if (!res) {
      return;
    }
    const confirmed = await this.dialog().open({
      title: 'Cancel reservation',
      message: `Cancel ${res.reservationNumber}? This releases the room for those dates.`,
      confirmLabel: 'Cancel reservation',
    });
    if (confirmed) {
      this.run(this.service.cancel(res.reservationId), 'Reservation cancelled.');
    }
  }

  protected async remove(): Promise<void> {
    const res = this.reservation();
    if (!res) {
      return;
    }
    const confirmed = await this.dialog().open({
      title: 'Delete reservation',
      message: 'Reservations are kept for history: this cancels the booking instead of erasing it.',
      confirmLabel: 'Cancel booking',
    });
    if (!confirmed) {
      return;
    }
    this.busy.set(true);
    this.service.remove(res.reservationId).subscribe({
      next: () => this.router.navigate(['/reservations']),
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(err.message);
      },
    });
  }

  private run(request: ReturnType<ReservationService['checkIn']>, message: string): void {
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    request.subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.reservation.set(updated);
        this.notice.set(message);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(err.message);
      },
    });
  }
}
