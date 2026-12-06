import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GuestService } from '../../core/services/guest.service';
import { ApiError } from '../../core/api-error';
import { FieldErrorComponent } from '../../shared/field-error.component';

@Component({
  selector: 'app-guest-form',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  templateUrl: './guest-form.component.html',
})
export class GuestFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(GuestService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly guestId = signal<number | null>(null);
  protected readonly guestCode = signal<string | null>(null);
  protected readonly error = signal('');
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    phone: [
      '',
      [Validators.required, Validators.pattern(/^[0-9+()\- ]{7,20}$/)],
    ],
    email: ['', [Validators.email, Validators.maxLength(120)]],
    address: ['', [Validators.maxLength(255)]],
    identityType: ['', [Validators.maxLength(40)]],
    identityReference: ['', [Validators.maxLength(60)]],
  });

  get isEdit(): boolean {
    return this.guestId() !== null;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      return;
    }
    const id = Number(idParam);
    this.guestId.set(id);
    this.service.get(id).subscribe({
      next: (guest) => {
        this.guestCode.set(guest.guestCode);
        this.form.patchValue({
          fullName: guest.fullName,
          phone: guest.phone,
          email: guest.email ?? '',
          address: guest.address ?? '',
          identityType: guest.identityType ?? '',
          identityReference: guest.identityReference ?? '',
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
      fullName: raw.fullName.trim(),
      phone: raw.phone.trim(),
      email: raw.email.trim() || null,
      address: raw.address.trim() || null,
      identityType: raw.identityType.trim() || null,
      identityReference: raw.identityReference.trim() || null,
    };
    this.saving.set(true);
    const id = this.guestId();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/guests', saved.guestId]);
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
