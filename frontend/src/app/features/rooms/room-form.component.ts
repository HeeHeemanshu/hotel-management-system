import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ROOM_STATUSES, RoomStatus, RoomType } from '../../core/models';
import { RoomService } from '../../core/services/room.service';
import { RoomTypeService } from '../../core/services/room-type.service';
import { ApiError } from '../../core/api-error';
import { FieldErrorComponent } from '../../shared/field-error.component';
import { titleCase } from '../../core/format';

@Component({
  selector: 'app-room-form',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, CurrencyPipe],
  templateUrl: './room-form.component.html',
})
export class RoomFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(RoomService);
  private readonly roomTypeService = inject(RoomTypeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly roomId = signal<number | null>(null);
  protected readonly roomTypes = signal<RoomType[]>([]);
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly statuses = ROOM_STATUSES;
  protected readonly titleCase = titleCase;

  protected readonly form = this.fb.nonNullable.group({
    roomNumber: [
      '',
      [
        Validators.required,
        Validators.maxLength(10),
        Validators.pattern(/^[A-Za-z0-9-]+$/),
      ],
    ],
    floor: [1, [Validators.required, Validators.min(-5), Validators.max(200)]],
    roomTypeId: [0, [Validators.required, Validators.min(1)]],
    roomStatus: ['AVAILABLE' as RoomStatus, [Validators.required]],
    active: [true],
  });

  get isEdit(): boolean {
    return this.roomId() !== null;
  }

  ngOnInit(): void {
    this.roomTypeService.list().subscribe({
      next: (types) => this.roomTypes.set(types),
      error: (err: ApiError) => this.error.set(err.message),
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      return;
    }
    const id = Number(idParam);
    this.roomId.set(id);
    this.service.get(id).subscribe({
      next: (room) => {
        this.form.patchValue({
          roomNumber: room.roomNumber,
          floor: room.floor,
          roomTypeId: room.roomTypeId,
          roomStatus: room.roomStatus,
          active: room.active,
        });
      },
      error: (err: ApiError) => this.error.set(err.message),
    });
  }

  protected submit(): void {
    this.error.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    const payload = {
      roomNumber: raw.roomNumber.trim(),
      floor: Number(raw.floor),
      roomTypeId: Number(raw.roomTypeId),
      roomStatus: raw.roomStatus,
      active: raw.active,
    };
    this.saving.set(true);
    const id = this.roomId();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/rooms', saved.roomId]);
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
}
