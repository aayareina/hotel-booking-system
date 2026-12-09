import { HotelDatePipe, TranslatePipe } from '../../core/i18n';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { money } from '../../shared/stay';
import { AdminApi, Dashboard } from './admin-api';
import { StaffSession } from './admin-session';
import { resource } from './admin-state';

@Component({
  imports: [HotelDatePipe, FormsModule, TranslatePipe],
  template: `
    @if (can()?.dashboard) {
      <div class="overview-heading"><h1>{{ 'member.dashboard' | t }}</h1>
      <form class="staff-filters" (submit)="$event.preventDefault(); load()">
        <label>{{ 'member.selectedDate' | t }}<input type="date" [(ngModel)]="selected" name="date" /></label>
        <button class="button">{{ 'member.search' | t }}</button>
        <button type="button" class="plain-button" (click)="selected=''; load()">{{ 'member.today' | t }}</button>
      </form></div>
      @if (result.loading() && !result.data()) { <p role="status">{{ 'member.loading' | t }}</p> }
      @if (result.error()) { <p class="notice error" role="alert">{{ result.error() }}</p> }
      @if (result.data(); as row) {
        <p class="staff-date">{{ 'member.hotelDate' | t }} {{ row.date | hotelDate }} @if (row.selected_date && row.selected_date !== row.date) { · {{ 'member.selectedDate' | t }} {{ row.selected_date | hotelDate }} }</p>
        <section class="overview-section"><h2>{{ 'staff.inventory' | t }}</h2>
        <div class="staff-metrics inventory-metrics">
          @for (card of inventory; track card) {
            <article class="staff-metric"><p>{{ 'metric.' + card | t }}</p><strong>{{ row[card] ?? 0 }}</strong></article>
          }
        </div></section>
        <div class="overview-bottom">
          <section class="overview-section"><h2>{{ 'staff.stays' | t }}</h2>
            <div class="staff-metrics">@for (card of stays; track card) {
              <article class="staff-metric"><p>{{ 'metric.' + card | t }}</p><strong>{{ row[card] }}</strong></article>
            }</div>
          </section>
          <section class="overview-section"><h2>{{ 'staff.accounts' | t }}</h2><div class="staff-metrics">
          <article class="staff-metric"><p>{{ 'member.awaiting' | t }}</p><strong>{{ row.pending_payments ?? 0 }}</strong><small>{{ money(row.pending_amount ?? 0) }}</small></article>
          <article class="staff-metric staff-revenue"><p>{{ 'member.revenue' | t }}</p><strong>{{ money(row.revenue) }}</strong></article>
          </div></section>
        </div>
      }
    }
  `,
})
export class AdminOverview {
  private readonly api = inject(AdminApi);
  private readonly staff = inject(StaffSession);
  readonly can = () => this.staff.current()?.capabilities;
  readonly result = resource<Dashboard>();
  readonly money = money;
  selected = '';
  readonly inventory = ['total_rooms','available_rooms','reserved_rooms','occupied_rooms','out_of_service_rooms'] as const;
  readonly stays = ['arrivals','departures','active_reservations'] as const;
  constructor() {
    if (this.can()?.dashboard) this.load();
    interval(60000).pipe(takeUntilDestroyed()).subscribe(() => { if (this.can()?.dashboard) this.load(); });
  }
  load() { this.result.load(this.api.dashboard(this.selected)); }
}
