import { HotelDatePipe, TranslatePipe, translate } from '../../core/i18n';
import { interval } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject } from '@angular/core';
import { AdminApi, FrontDesk, Reservation } from './admin-api';
import { StaffSession } from './admin-session';
import { mutation, resource } from './admin-state';
import { ReservationTable } from './reservation-table';

@Component({
  imports: [HotelDatePipe, TranslatePipe, ReservationTable],
  template: `
    <div class="staff-heading"><div><h1>{{ 'staff.frontDesk' | t }}</h1><p>{{ 'staff.deskHint' | t }}</p></div>
      <button class="button outline" (click)="load()" [disabled]="result.loading() || action.saving()">{{ 'staff.refresh' | t }}</button></div>
    @if (action.feedback()) { <p class="notice success" role="status">{{ action.feedback() | t }}</p> }
    @if (action.error()) { <p class="notice error" role="alert">{{ action.error() }}</p> }
    @if (result.loading()) { <p class="notice" role="status">{{ 'member.loading' | t }}</p> }
    @else if (result.error()) { <p class="notice error" role="alert">{{ result.error() }}</p> }
    @else if (result.data(); as desk) {
      <p class="staff-date"><span>{{ 'member.hotelDate' | t }}</span> {{ desk.date | hotelDate }}</p>
      <div class="staff-stack">
        <app-reservation-table [rows]="desk.arrivals" [caption]="'staff.arrivals' | t" [mode]="canChange() ? 'arrival' : 'none'" [busy]="action.saving()" (selected)="process($event, 'check-in')" />
        <app-reservation-table [rows]="desk.departures" [caption]="'staff.departures' | t" [mode]="canChange() ? 'departure' : 'none'" [busy]="action.saving()" (selected)="process($event, 'check-out')" />
      </div>
    }
  `,
})
export class AdminDesk {
  private readonly api = inject(AdminApi);
  private readonly staff = inject(StaffSession);
  readonly canChange = () => this.staff.current()?.capabilities.changeBooking;
  readonly result = resource<FrontDesk>();
  readonly action = mutation();
  constructor() { this.load(); interval(60000).pipe(takeUntilDestroyed()).subscribe(()=>this.load()); }
  load() { this.result.load(this.api.frontDesk()); }
  process(row: Reservation, operation: 'check-in' | 'check-out') {
    if (!window.confirm(translate('staff.confirmStatus', {id: row.id, status: translate(operation === 'check-in' ? 'staff.checkIn' : 'staff.checkOut')}))) return;
    this.action.run(this.api.deskAction(row.id, operation), operation === 'check-in' ? 'event.booking.checked_in' : 'event.booking.checked_out', () => this.load());
  }
}
