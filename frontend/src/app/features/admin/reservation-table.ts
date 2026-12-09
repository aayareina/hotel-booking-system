import { HotelDatePipe, TranslatePipe } from '../../core/i18n';
import { Component, input, output } from '@angular/core';
import { money, statusLabel } from '../../shared/stay';
import { Reservation } from './admin-api';

@Component({
  imports: [HotelDatePipe, TranslatePipe],
  selector: 'app-reservation-table',
  template: `
    <div class="staff-panel staff-table-wrap">
      <table class="staff-table"><caption>{{ caption() }}</caption>
        <thead><tr><th>{{ 'staff.reservation' | t }}</th><th>{{ 'staff.guest' | t }}</th><th>{{ 'staff.room' | t }}</th><th>{{ 'staff.arrival' | t }}</th><th>{{ 'staff.departure' | t }}</th><th>{{ 'common.total' | t }}</th><th>{{ 'member.status' | t }}</th>
          @if (mode() !== 'none') { <th><span class="visually-hidden">{{ 'staff.actions' | t }}</span></th> }
        </tr></thead>
        <tbody>@for (row of rows(); track row.id) {
          <tr [id]="'booking-' + row.id"><th scope="row">#{{ row.id }}</th><td>{{ row.guest.name || row.guest.email || ('staff.guest' | t) + ' #' + row.guest.id }}</td><td>{{ row.room_number }}</td>
            <td>{{ row.check_in | hotelDate }}</td><td>{{ row.check_out | hotelDate }}</td><td>{{ money(row.total_price) }}</td>
            <td><span class="badge" [attr.data-status]="row.status">{{ label(row.status) }}</span></td>
            @if (mode() !== 'none') {
              <td>
                @if (mode() === 'detail') { <button class="plain-button" (click)="selected.emit(row)" [disabled]="busy()">{{ 'staff.view' | t }}</button> }
                @else if (mode() === 'arrival' && row.status === 'confirmed') { <button class="button button-small outline" (click)="selected.emit(row)" [disabled]="busy()">{{ 'staff.checkIn' | t }}</button> }
                @else if (mode() === 'departure' && row.status === 'checked_in') { <button class="button button-small outline" (click)="selected.emit(row)" [disabled]="busy()">{{ 'staff.checkOut' | t }}</button> }
              </td>
            }
          </tr>
        } @empty { <tr><td [attr.colspan]="mode() === 'none' ? 7 : 8">{{ 'staff.emptyReservations' | t }}</td></tr> }</tbody>
      </table>
    </div>
  `,
})
export class ReservationTable {
  readonly rows = input.required<Reservation[]>();
  readonly caption = input('Reservations');
  readonly mode = input<'none' | 'detail' | 'arrival' | 'departure'>('none');
  readonly busy = input(false);
  readonly selected = output<Reservation>();
  readonly label = statusLabel;
  readonly money = money;
}
