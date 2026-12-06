import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { RoomType, RoomTypePayload } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class RoomTypeService extends ApiService {
  list(search?: string): Observable<RoomType[]> {
    return this.httpGet<RoomType[]>('/room-types', { search });
  }

  get(id: number): Observable<RoomType> {
    return this.httpGet<RoomType>(`/room-types/${id}`);
  }

  create(payload: RoomTypePayload): Observable<RoomType> {
    return this.httpPost<RoomType>('/room-types', payload);
  }

  update(id: number, payload: RoomTypePayload): Observable<RoomType> {
    return this.httpPut<RoomType>(`/room-types/${id}`, payload);
  }

  remove(id: number): Observable<void> {
    return this.httpDelete(`/room-types/${id}`);
  }
}
