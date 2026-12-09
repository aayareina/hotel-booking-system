import { HotelDatePipe, TranslatePipe, translate } from '../../core/i18n';
import { Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PaymentMethod, PaymentStatus } from '../../core/api';
import { money, statusLabel } from '../../shared/stay';
import { AdminApi, ManagedPayment } from './admin-api';
import { StaffSession } from './admin-session';
import { mutation, resource } from './admin-state';

@Component({
  imports: [HotelDatePipe, TranslatePipe, ReactiveFormsModule],
  template: `
    <div class="staff-heading"><div><h1>{{ 'member.payments' | t }}</h1><p>{{ 'staff.paymentsHint' | t }}</p></div></div>
    <form class="staff-panel staff-filters" [formGroup]="filter" (ngSubmit)="search()">
      <label>{{ 'member.search' | t }}<input formControlName="q" [placeholder]="'staff.paymentSearch' | t" /></label>
      <label>{{ 'member.status' | t }}<select formControlName="status"><option value="">{{ 'staff.allStatuses' | t }}</option>@for (status of statuses; track status) { <option [value]="status">{{ label(status) }}</option> }</select></label>
      <label>{{ 'staff.method' | t }}<select formControlName="method"><option value="">{{ 'staff.allMethods' | t }}</option>@for (method of methods; track method) { <option [value]="method">{{ label(method) }}</option> }</select></label>
      <label>{{ 'staff.createdOn' | t }}<input type="date" formControlName="date" /></label>
      <button class="button">{{ 'member.search' | t }}</button><button class="plain-button" type="button" (click)="clear()">{{ 'staff.reset' | t }}</button>
    </form>
    @if (action.feedback()) { <p class="notice success" role="status">{{ action.feedback() | t }}</p> }
    @if (action.error()) { <p class="notice error" role="alert">{{ action.error() }}</p> }
    @if (list.loading()) { <p class="notice" role="status">{{ 'member.loading' | t }}</p> }
    @else if (list.error()) { <p class="notice error" role="alert">{{ list.error() }}</p><button class="button outline" (click)="load()">{{ 'bk.retry' | t }}</button> }
    @else if (list.data(); as rows) {
      <div class="staff-metrics">
        <article class="staff-metric"><p>{{ 'staff.collected' | t }}</p><strong>{{ money(totals().paid) }}</strong><small>{{ 'staff.paidRows' | t }}</small></article>
        <article class="staff-metric"><p>{{ 'staff.toCollect' | t }}</p><strong>{{ money(totals().pending) }}</strong><small>{{ 'staff.atHotel' | t }}</small></article>
        <article class="staff-metric"><p>{{ 'staff.refunded' | t }}</p><strong>{{ money(totals().refunded) }}</strong><small>{{ 'staff.returned' | t }}</small></article>
      </div>
      <div class="staff-panel staff-table-wrap">
        <table class="staff-table"><caption>{{ 'member.payments' | t }} · {{ rows.length }}</caption>
          <thead><tr><th>{{ 'staff.payment' | t }}</th><th>{{ 'staff.reservation' | t }}</th><th>{{ 'staff.guest' | t }}</th><th>{{ 'staff.method' | t }}</th><th>{{ 'staff.amount' | t }}</th><th>{{ 'member.status' | t }}</th><th>{{ 'staff.date' | t }}</th>
            @if (canChange()) { <th><span class="visually-hidden">{{ 'staff.actions' | t }}</span></th> }</tr></thead>
          <tbody>@for (row of rows; track row.id) {
            <tr [id]="'payment-' + row.id"><th scope="row">#{{ row.id }}</th><td>#{{ row.booking }} · {{ 'common.room' | t:{number:row.room_number} }}</td>
              <td>{{ row.guest.name || row.guest.email || ('staff.guest' | t) + ' #' + row.guest.id }}</td>
              <td>{{ label(row.method) }}@if (row.note) { <br /><small>{{ row.note }}</small> }</td>
              <td>{{ money(row.amount) }}<br /><small>{{ 'staff.of' | t }} {{ money(row.booking_total) }}</small></td>
              <td><span class="badge" [attr.data-status]="row.status">{{ label(row.status) }}</span></td>
              <td>{{ (row.paid_at || row.created_at) | hotelDate }}</td>
              @if (canChange()) {
                <td><div class="staff-actions">
                  @if (row.status === 'pending') {
                    <button class="button button-small" (click)="change(row, 'paid')" [disabled]="action.saving()">{{ 'staff.received' | t }}</button>
                    <button class="button button-small outline" (click)="change(row, 'cancelled')" [disabled]="action.saving()">{{ 'staff.void' | t }}</button>
                  } @else if (row.status === 'paid') {
                    <button class="button button-small outline" (click)="change(row, 'refunded')" [disabled]="action.saving()">{{ 'staff.refund' | t }}</button>
                  }
                </div></td>
              }
            </tr>
          } @empty { <tr><td [attr.colspan]="canChange() ? 8 : 7">{{ 'staff.noPayments' | t }}</td></tr> }</tbody>
        </table>
      </div>
    }
  `,
})
export class AdminPayments {
  private readonly api = inject(AdminApi);
  private readonly staff = inject(StaffSession);
  readonly canChange = () => this.staff.current()?.capabilities.changePayment;
  readonly list = resource<ManagedPayment[]>();
  readonly action = mutation();
  readonly filter = inject(FormBuilder).nonNullable.group({ q: '', status: '', method: '', date: '' });
  readonly statuses: PaymentStatus[] = ['pending', 'paid', 'failed', 'refunded', 'cancelled'];
  readonly methods: PaymentMethod[] = ['card', 'prepayment', 'cash'];
  readonly label = statusLabel;
  readonly money = money;
  private applied = this.filter.getRawValue();

  readonly totals = computed(() => {
    const sum = { paid: 0, pending: 0, refunded: 0 };
    for (const row of this.list.data() ?? []) {
      if (row.status === 'paid') sum.paid += Number(row.amount);
      else if (row.status === 'pending') sum.pending += Number(row.amount);
      else if (row.status === 'refunded') sum.refunded += Number(row.amount);
    }
    return sum;
  });

  constructor() { this.load(); }
  search() { this.applied = this.filter.getRawValue(); this.load(); }
  clear() { this.filter.reset(); this.search(); }
  load() { this.list.load(this.api.payments(this.applied)); }

  change(row: ManagedPayment, status: 'paid' | 'refunded' | 'cancelled') {
    const action = translate({paid: 'staff.received', refunded: 'staff.refund', cancelled: 'staff.void'}[status]);
    if (!window.confirm(translate('staff.confirmPayment', {action, id: row.id, amount: money(row.amount)}))) return;
    const done = { paid: 'event.payment.paid', refunded: 'event.payment.refunded', cancelled: 'event.payment.cancelled' }[status];
    this.action.run(this.api.changePayment(row.id, status), done, () => this.load());
  }
}
