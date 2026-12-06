import { Component, ContentChild, Input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export interface TableColumn {
  key: string;
  label: string;
  /** Optional cell renderer; falls back to row[key]. */
  cell?: (row: any) => string;
  align?: 'start' | 'end';
}

@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet],
  template: `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            @for (col of columns; track col.key) {
              <th [style.text-align]="col.align === 'end' ? 'right' : 'left'">{{ col.label }}</th>
            }
            @if (rowActions) {
              <th style="text-align: right">Actions</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows; track trackRow(row)) {
            <tr>
              @for (col of columns; track col.key) {
                <td [style.text-align]="col.align === 'end' ? 'right' : 'left'">
                  {{ col.cell ? col.cell(row) : row[col.key] }}
                </td>
              }
              @if (rowActions) {
                <td>
                  <div class="row-actions">
                    <ng-container *ngTemplateOutlet="rowActions; context: { $implicit: row }" />
                  </div>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
    @if (!rows || rows.length === 0) {
      <div class="table-empty">{{ emptyMessage }}</div>
    }
  `,
})
export class DataTableComponent {
  @Input() columns: TableColumn[] = [];
  @Input() rows: any[] = [];
  @Input() emptyMessage = 'Nothing to show yet.';
  @ContentChild(TemplateRef) rowActions?: TemplateRef<unknown>;

  protected trackRow(row: any): unknown {
    return row?.roomId ?? row?.guestId ?? row?.reservationId ?? row?.taskId ?? row?.roomTypeId ?? row;
  }
}
