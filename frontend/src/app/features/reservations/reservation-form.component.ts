import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Guest, Room } from '../../core/models';
import { ReservationService } from '../../core/services/reservation.service';
import { RoomService } from '../../core/services/room.service';
import { GuestService } from '../../core/services/guest.service';
import { ApiError } from '../../core/api-error';
import { FieldErrorComponent } from '../../shared/field-error.component';
import { addDaysISO, money, nightsBetween, todayISO } from '../../core/format';

@Component({
  selector: 'app-reservation-form',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  templateUrl: './reservation-form.component.html',
})
export class ReservationFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ReservationService);
  private readonly roomService = inject(RoomService);
  private readonly guestService = inject(GuestService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly reservationId = signal<number | null>(null);
  protected readonly reservationNumber = signal<string | null>(null);
  protected readonly guests = signal<Guest[]>([]);
  protected readonly availableRooms = signal<Room[]>([]);
  protected readonly currentRoom = signal<Room | null>(null);
  protected readonly availabilityLoading = signal(false);
  protected readonly availabilityError = signal('');
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly today = todayISO();
  protected readonly money = money;

  protected readonly form = this.fb.nonNullable.group({
    guestId: [0, [Validators.required, Validators.min(1)]],
    checkInDate: [todayISO(), [Validators.required]],
    checkOutDate: [addDaysISO(todayISO(), 1), [Validators.required]],
    roomId: [0, [Validators.required, Validators.min(1)]],
    guestCount: [1, [Validators.required, Validators.min(1), Validators.max(20)]],
  });

  protected readonly roomOptions = computed<Room[]>(() => {
    const list = [...this.availableRooms()];
    const current = this.currentRoom();
    if (current && !list.some((room) => room.roomId === current.roomId)) {
      list.unshift(current);
    }
    return list;
  });

  protected readonly selectedRoom = computed<Room | null>(() => {
    const id = this.form.controls.roomId.value;
    return this.roomOptions().find((room) => room.roomId === id) ?? null;
  });

  protected readonly nights = computed(() =>
    nightsBetween(this.form.controls.checkInDate.value, this.form.controls.checkOutDate.value),
  );

  protected readonly estimatedTotal = computed(
    () => this.nights() * (this.selectedRoom()?.baseRate ?? 0),
  );

  protected readonly occupancyError = computed(() => {
    const room = this.selectedRoom();
    if (!room) {
      return '';
    }
    const guests = this.form.controls.guestCount.value;
    return guests > room.maxOccupancy
      ? `${room.roomTypeName} allows at most ${room.maxOccupancy} guest(s)`
      : '';
  });

  get isEdit(): boolean {
    return this.reservationId() !== null;
  }

  ngOnInit(): void {
    this.guestService.list().subscribe({
      next: (rows) => this.guests.set(rows),
      error: (err: ApiError) => this.error.set(err.message),
    });

    this.form.controls.checkInDate.valueChanges.subscribe(() => this.onDatesChanged());
    this.form.controls.checkOutDate.valueChanges.subscribe(() => this.onDatesChanged());

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.reservationId.set(id);
      this.service.get(id).subscribe({
        next: (reservation) => {
          this.reservationNumber.set(reservation.reservationNumber);
          this.form.patchValue(
            {
              guestId: reservation.guestId,
              checkInDate: reservation.checkInDate,
              checkOutDate: reservation.checkOutDate,
              roomId: reservation.roomId,
              guestCount: reservation.guestCount,
            },
            { emitEvent: false },
          );
          this.roomService.get(reservation.roomId).subscribe({
            next: (room) => {
              this.currentRoom.set(room);
              this.loadAvailability();
            },
            error: (err: ApiError) => this.error.set(err.message),
          });
        },
        error: (err: ApiError) => this.error.set(err.message),
      });
      return;
    }

    this.loadAvailability();
  }

  protected loadAvailability(): void {
    const { checkInDate, checkOutDate } = this.form.getRawValue();
    if (!checkInDate || !checkOutDate || checkOutDate <= checkInDate) {
      this.availableRooms.set([]);
      this.availabilityError.set('Choose a check-out date after the check-in date to see rooms.');
      return;
    }
    this.availabilityLoading.set(true);
    this.availabilityError.set('');
    this.roomService.availability(checkInDate, checkOutDate).subscribe({
      next: (rooms) => {
        this.availableRooms.set(rooms);
        this.availabilityLoading.set(false);
        if (rooms.length === 0) {
          this.availabilityError.set('No rooms are free for these dates. Try different dates.');
        }
      },
      error: (err: ApiError) => {
        this.availabilityLoading.set(false);
        this.availabilityError.set(err.message);
      },
    });
  }

  protected submit(): void {
    this.error.set('');
    this.form.markAllAsTouched();
    const { checkInDate, checkOutDate } = this.form.getRawValue();
    if (checkOutDate <= checkInDate) {
      this.form.controls.checkOutDate.setErrors({
        ...(this.form.controls.checkOutDate.errors ?? {}),
        dateOrder: 'Check-out date must be after check-in date',
      });
      return;
    }
    if (this.occupancyError()) {
      return;
    }
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    const payload = {
      guestId: Number(raw.guestId),
      roomId: Number(raw.roomId),
      checkInDate: raw.checkInDate,
      checkOutDate: raw.checkOutDate,
      guestCount: Number(raw.guestCount),
    };
    this.saving.set(true);
    const id = this.reservationId();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/reservations', saved.reservationId]);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.error.set(err.message);
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          const control = this.form.get(field);
          if (control) {
            control.setErrors({ ...(control.errors ?? {}), server: message });
            control.markAsTouched();
          }
        }
      },
    });
  }

  private onDatesChanged(): void {
    this.loadAvailability();
    this.form.controls.checkOutDate.updateValueAndValidity({ emitEvent: false });
  }
}
