import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RoomTypeService } from '../../core/services/room-type.service';
import { ApiError } from '../../core/api-error';
import { FieldErrorComponent } from '../../shared/field-error.component';

@Component({
  selector: 'app-room-type-form',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  templateUrl: './room-type-form.component.html',
})
export class RoomTypeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(RoomTypeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly roomTypeId = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    typeName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    description: ['', [Validators.maxLength(255)]],
    baseRate: [0, [Validators.required, Validators.min(0)]],
    maxOccupancy: [2, [Validators.required, Validators.min(1), Validators.max(20)]],
  });

  get isEdit(): boolean {
    return this.roomTypeId() !== null;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      return;
    }
    const id = Number(idParam);
    this.roomTypeId.set(id);
    this.service.get(id).subscribe({
      next: (type) => {
        this.form.patchValue({
          typeName: type.typeName,
          description: type.description ?? '',
          baseRate: type.baseRate,
          maxOccupancy: type.maxOccupancy,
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
      typeName: raw.typeName.trim(),
      description: raw.description.trim() || null,
      baseRate: Number(raw.baseRate),
      maxOccupancy: Number(raw.maxOccupancy),
    };
    this.saving.set(true);
    const id = this.roomTypeId();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/room-types', saved.roomTypeId]);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.error.set(err.message);
        this.applyFieldErrors(err.fieldErrors);
      },
    });
  }

  private applyFieldErrors(fieldErrors: Record<string, string>): void {
    for (const [field, message] of Object.entries(fieldErrors)) {
      const control = this.form.get(field);
      if (control) {
        control.setErrors({ ...(control.errors ?? {}), server: message });
        control.markAsTouched();
      }
    }
  }
}
