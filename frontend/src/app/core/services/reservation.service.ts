import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Reservation, ReservationPayload } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ReservationService extends ApiService {
  list(search?: string): Observable<Reservation[]> {
    return this.httpGet<Reservation[]>('/reservations', { search });
  }

  get(id: number): Observable<Reservation> {
    return this.httpGet<Reservation>(`/reservations/${id}`);
  }

  create(payload: ReservationPayload): Observable<Reservation> {
    return this.httpPost<Reservation>('/reservations', payload);
  }

  /** Also used to modify dates, room or guest count. */
  update(id: number, payload: ReservationPayload): Observable<Reservation> {
    return this.httpPut<Reservation>(`/reservations/${id}`, payload);
  }

  checkIn(id: number): Observable<Reservation> {
    return this.httpPost<Reservation>(`/reservations/${id}/check-in`, {});
  }

  checkOut(id: number): Observable<Reservation> {
    return this.httpPost<Reservation>(`/reservations/${id}/check-out`, {});
  }

  cancel(id: number): Observable<Reservation> {
    return this.httpPost<Reservation>(`/reservations/${id}/cancel`, {});
  }

  remove(id: number): Observable<void> {
    return this.httpDelete(`/reservations/${id}`);
  }
}
