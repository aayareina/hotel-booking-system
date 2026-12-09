import { HotelDatePipe, TranslatePipe } from '../../core/i18n';
import { money } from '../../shared/stay';
import { Profile, OwnReview } from '../../core/member';
import { Payment } from '../../core/api';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AdminApi, Guest, Reservation } from './admin-api';
import { resource } from './admin-state';
import { ReservationTable } from './reservation-table';

@Component({
  imports: [HotelDatePipe, TranslatePipe, ReactiveFormsModule, ReservationTable],
  template: `
    <div class="staff-heading"><div><h1>{{ 'staff.guests' | t }}</h1><p>{{ 'staff.guestsHint' | t }}</p></div></div>
    <form class="staff-panel staff-filters" (ngSubmit)="search()">
      <label>{{ 'staff.nameOrEmail' | t }}<input [formControl]="query" [placeholder]="'staff.searchGuests' | t" /></label><button class="button">{{ 'member.search' | t }}</button>
    </form>
    @if (detail.loading()) { <p class="notice" role="status">{{ 'member.loading' | t }}</p> }
    @if (detail.error()) { <p class="notice error" role="alert">{{ detail.error() }}</p> }
    @if (detail.data(); as record) {
      <section class="staff-editor">
        <div class="staff-panel staff-panel-heading"><div><h2>{{ record.guest.name || record.guest.email || ('staff.guest' | t) + ' #' + record.guest.id }}</h2><p>{{ record.guest.email || ('staff.unlisted' | t) }}</p></div>
          <button class="plain-button" (click)="detail.clear()">{{ 'member.close' | t }}</button>
        </div>
        <section class="staff-panel">
          @if (record.profile.photo) { <img class="profile-avatar large" [src]="record.profile.photo" alt="" /> }
          <p>{{ record.profile.phone }} · {{ record.guest.date_joined | hotelDate }}</p>
          <h3>{{ 'member.payments' | t }}</h3>
          @for (payment of record.payments; track payment.id) { <p>#{{ payment.id }} · {{ money(payment.amount) }} · {{ 'st.' + payment.status | t }}</p> }
          <h3>{{ 'member.reviews' | t }}</h3>
          @for (review of record.reviews; track review.id) { <p>{{ review.rating }}/5 · {{ review.comment }}</p> }
        </section>
        <app-reservation-table [rows]="record.bookings" [caption]="'staff.bookingHistory' | t" />
      </section>
    }
    @if (list.loading()) { <p class="notice" role="status">{{ 'member.loading' | t }}</p> }
    @else if (list.error()) { <p class="notice error" role="alert">{{ list.error() }}</p><button class="button outline" (click)="search()">{{ 'bk.retry' | t }}</button> }
    @else if (list.data(); as rows) {
      <div class="staff-panel staff-table-wrap"><table class="staff-table"><caption>{{ 'staff.guests' | t }} · {{ rows.length }}</caption>
        <thead><tr><th>{{ 'staff.name' | t }}</th><th>{{ 'staff.email' | t }}</th><th>{{ 'staff.registered' | t }}</th><th><span class="visually-hidden">{{ 'staff.actions' | t }}</span></th></tr></thead>
        <tbody>@for (guest of rows; track guest.id) {
          <tr><th scope="row">{{ guest.name || ('staff.guest' | t) + ' #' + guest.id }}</th><td>{{ guest.email || ('staff.unlisted' | t) }}</td>
            <td>{{ guest.date_joined | hotelDate }}</td><td><button class="plain-button" (click)="view(guest.id)">{{ 'staff.viewHistory' | t }}</button></td></tr>
        } @empty { <tr><td colspan="4">{{ 'staff.noGuests' | t }}</td></tr> }</tbody>
      </table></div>
    }
  `,
})
export class AdminGuests {
  readonly money = money;
  private readonly api = inject(AdminApi);
  readonly query = new FormControl('', { nonNullable: true });
  readonly list = resource<Guest[]>();
  readonly detail = resource<{ guest: Guest; bookings: Reservation[];profile:Profile;payments:Payment[];reviews:OwnReview[] }>();
  constructor() { this.search(); }
  search() { this.list.load(this.api.guests(this.query.value)); }
  view(id: number) { this.detail.clear(); this.detail.load(this.api.guest(id)); }
}
