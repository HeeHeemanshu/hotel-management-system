import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { toApiError } from '../api-error';

/**
 * Thin typed wrapper around HttpClient. All feature services extend it so
 * error handling and the API base path live in one place.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  protected readonly baseUrl = '/api';
  protected readonly http = inject(HttpClient);

  protected httpGet<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined>,
  ): Observable<T> {
    return this.http
      .get<T>(`${this.baseUrl}${path}`, { params: this.toParams(params) })
      .pipe(catchError(this.handle));
  }

  protected httpPost<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .post<T>(`${this.baseUrl}${path}`, body)
      .pipe(catchError(this.handle));
  }

  protected httpPut<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .put<T>(`${this.baseUrl}${path}`, body)
      .pipe(catchError(this.handle));
  }

  protected httpPatch<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .patch<T>(`${this.baseUrl}${path}`, body)
      .pipe(catchError(this.handle));
  }

  protected httpDelete(path: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}${path}`).pipe(catchError(this.handle));
  }

  private toParams(params?: Record<string, string | number | boolean | undefined>): HttpParams {
    let httpParams = new HttpParams();
    if (!params) {
      return httpParams;
    }
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }

  private handle = (error: HttpErrorResponse) => throwError(() => toApiError(error));
}
