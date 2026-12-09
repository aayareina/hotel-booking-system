import { ContentPipe, HotelDatePipe, LOCALES, language, TranslatePipe } from '../../core/i18n';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { hotelToday, money, statusLabel } from '../../shared/stay';
import { AdminApi, HotelReport } from './admin-api';
import { resource } from './admin-state';

@Component({
  imports: [ContentPipe, HotelDatePipe, TranslatePipe, ReactiveFormsModule],
  template: `
    <div class="staff-heading"><div><h1>{{ 'staff.reports' | t }}</h1><p>{{ 'staff.reportHint' | t }}</p></div></div>
    <form class="staff-panel staff-filters" [formGroup]="form" (ngSubmit)="load()">
      <label>{{ 'member.from' | t }}<input type="date" formControlName="start" required /></label>
      <label>{{ 'member.to' | t }}<input type="date" formControlName="end" required [min]="form.value.start || ''" /></label>
      <button class="button">{{ 'staff.runReport' | t }}</button>
      @if (form.invalid && form.touched) { <p class="field-error">{{ 'staff.reportRangeError' | t }}</p> }
    </form>
    @if (result.loading()) { <p class="notice" role="status">{{ 'member.loading' | t }}</p> }
    @else if (result.error()) { <p class="notice error" role="alert">{{ result.error() }}</p> }
    @else if (result.data(); as report) {
      <p class="staff-date"><span>{{ 'staff.range' | t }}</span> {{ report.start | hotelDate }} – {{ report.end | hotelDate }}</p>
      <div class="staff-metrics">
        <article class="staff-metric"><p>{{ 'staff.reservations' | t }}</p><strong>{{ report.bookings }}</strong><small>{{ 'staff.staysInRange' | t }}</small></article>
        <article class="staff-metric"><p>{{ 'staff.occupancy' | t }}</p><strong>{{ percent(report.occupancy_percent) }}</strong><small>{{ 'staff.nights' | t:{used:report.occupied_nights,total:report.capacity_nights} }}</small></article>
        <article class="staff-metric"><p>{{ 'staff.revenue' | t }}</p><strong>{{ money(report.revenue) }}</strong><small>{{ 'staff.revenueHint' | t }}</small></article>
      </div>
      <div class="staff-report-grid">
        <div class="staff-panel staff-table-wrap"><table class="staff-table"><caption>{{ 'staff.byStatus' | t }}</caption><thead><tr><th>{{ 'member.status' | t }}</th><th>{{ 'staff.bookings' | t }}</th></tr></thead>
          <tbody>@for (status of statuses; track status) { <tr><th scope="row">{{ label(status) }}</th><td>{{ report.by_status[status] }}</td></tr> }</tbody></table></div>
        <div class="staff-panel staff-table-wrap"><table class="staff-table"><caption>{{ 'staff.popular' | t }}</caption><thead><tr><th>{{ 'rooms.type' | t }}</th><th>{{ 'staff.bookings' | t }}</th></tr></thead>
          <tbody>@for (row of report.popular_room_types; track row.name) { <tr><th scope="row">{{ row.name | content }}</th><td>{{ row.bookings }}</td></tr> }
          @empty { <tr><td colspan="2">{{ 'staff.noBookings' | t }}</td></tr> }</tbody></table></div>
        @if (report.revenue_by_method; as byMethod) {
          <div class="staff-panel staff-table-wrap"><table class="staff-table"><caption>{{ 'staff.byMethod' | t }}</caption><thead><tr><th>{{ 'staff.method' | t }}</th><th>{{ 'staff.amount' | t }}</th></tr></thead>
            <tbody>@for (method of methods; track method) { <tr><th scope="row">{{ label(method) }}</th><td>{{ money(byMethod[method]) }}</td></tr> }
            <tr><th scope="row">{{ 'staff.refunded' | t }}</th><td>{{ money(report.refunded ?? 0) }}</td></tr></tbody></table></div>
        }
      </div>
    }
  `,
})
export class AdminReports {
  private readonly api = inject(AdminApi);
  readonly result = resource<HotelReport>();
  private readonly today = hotelToday();
  readonly form = inject(FormBuilder).nonNullable.group({
    start: [this.today.slice(0, 7) + '-01', Validators.required],
    end: [this.today, Validators.required],
  }, { validators: control => {
    const days = (Date.parse(control.value.end) - Date.parse(control.value.start)) / 86_400_000;
    return days >= 0 && days <= 365 ? null : { dateRange: true };
  } });
  readonly methods = ['card', 'prepayment', 'cash'] as const;
  readonly statuses = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'] as const;
  readonly label = statusLabel;
  readonly money = money;
  percent(value: number) {
    return new Intl.NumberFormat(LOCALES[language()], {style: 'percent', maximumFractionDigits: 2}).format(value / 100);
  }
  constructor() { this.load(); }
  load() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { start, end } = this.form.getRawValue();
    this.result.load(this.api.reports(start, end));
  }
}
