import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Room, RoomPayload, RoomStatus } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class RoomService extends ApiService {
  list(filters: { search?: string; status?: RoomStatus | ''; activeOnly?: boolean } = {}): Observable<Room[]> {
    return this.httpGet<Room[]>('/rooms', {
      search: filters.search,
      status: filters.status,
      activeOnly: filters.activeOnly ?? false,
    });
  }

  get(id: number): Observable<Room> {
    return this.httpGet<Room>(`/rooms/${id}`);
  }

  availability(from: string, to: string): Observable<Room[]> {
    return this.httpGet<Room[]>('/rooms/availability', { from, to });
  }

  create(payload: RoomPayload): Observable<Room> {
    return this.httpPost<Room>('/rooms', payload);
  }

  update(id: number, payload: RoomPayload): Observable<Room> {
    return this.httpPut<Room>(`/rooms/${id}`, payload);
  }

  setStatus(id: number, status: RoomStatus): Observable<Room> {
    return this.httpPatch<Room>(`/rooms/${id}/status?status=${status}`, {});
  }

  /** Soft delete: deactivates the room. */
  deactivate(id: number): Observable<void> {
    return this.httpDelete(`/rooms/${id}`);
  }
}
