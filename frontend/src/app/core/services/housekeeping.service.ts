import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HousekeepingTask, HousekeepingTaskPayload, TaskStatus } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class HousekeepingService extends ApiService {
  list(filters: { status?: TaskStatus | ''; date?: string } = {}): Observable<HousekeepingTask[]> {
    return this.httpGet<HousekeepingTask[]>('/housekeeping-tasks', {
      status: filters.status,
      date: filters.date,
    });
  }

  get(id: number): Observable<HousekeepingTask> {
    return this.httpGet<HousekeepingTask>(`/housekeeping-tasks/${id}`);
  }

  create(payload: HousekeepingTaskPayload): Observable<HousekeepingTask> {
    return this.httpPost<HousekeepingTask>('/housekeeping-tasks', payload);
  }

  update(id: number, payload: HousekeepingTaskPayload): Observable<HousekeepingTask> {
    return this.httpPut<HousekeepingTask>(`/housekeeping-tasks/${id}`, payload);
  }

  start(id: number): Observable<HousekeepingTask> {
    return this.httpPost<HousekeepingTask>(`/housekeeping-tasks/${id}/start`, {});
  }

  /** Marks the task completed; the room becomes ready when nothing else is open. */
  complete(id: number): Observable<HousekeepingTask> {
    return this.httpPost<HousekeepingTask>(`/housekeeping-tasks/${id}/complete`, {});
  }

  remove(id: number): Observable<void> {
    return this.httpDelete(`/housekeeping-tasks/${id}`);
  }
}
