import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Guest, GuestPayload } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class GuestService extends ApiService {
  list(search?: string): Observable<Guest[]> {
    return this.httpGet<Guest[]>('/guests', { search });
  }

  get(id: number): Observable<Guest> {
    return this.httpGet<Guest>(`/guests/${id}`);
  }

  create(payload: GuestPayload): Observable<Guest> {
    return this.httpPost<Guest>('/guests', payload);
  }

  update(id: number, payload: GuestPayload): Observable<Guest> {
    return this.httpPut<Guest>(`/guests/${id}`, payload);
  }

  remove(id: number): Observable<void> {
    return this.httpDelete(`/guests/${id}`);
  }
}
