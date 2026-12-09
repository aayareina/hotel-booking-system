import { ContentPipe, HotelDatePipe, TranslatePipe, translate } from '../../core/i18n';
import { HotelApi } from '../../core/api';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Booking, PaymentMethod } from '../../core/api';
import { money, statusLabel } from '../../shared/stay';
import { AdminApi, ManagedPayment, Reservation } from './admin-api';
import { StaffSession } from './admin-session';
import { mutation, resource } from './admin-state';
import { ReservationTable } from './reservation-table';

@Component({ imports: [ContentPipe, HotelDatePipe, TranslatePipe, ReactiveFormsModule, ReservationTable], templateUrl: './admin-reservations.html' })
export class AdminReservations {
  private readonly api = inject(AdminApi);
  private readonly staff = inject(StaffSession);
  readonly canChange = () => this.staff.current()?.capabilities.changeBooking;
  readonly canSeePayments = () => this.staff.current()?.capabilities.payments;
  readonly canRecord = () => this.staff.current()?.capabilities.recordPayment;
  readonly canChangePayment = () => this.staff.current()?.capabilities.changePayment;
  readonly payments = resource<ManagedPayment[]>();
  readonly paymentAction = mutation();
  readonly paymentMethods: PaymentMethod[] = ['cash', 'card', 'prepayment'];
  readonly paymentForm = inject(FormBuilder).nonNullable.group({ method: 'cash' as PaymentMethod, amount: '', note: '' });
  readonly list = resource<Reservation[]>();
  readonly detail = resource<Reservation>();
  readonly action = mutation();
  readonly filter = inject(FormBuilder).nonNullable.group({ q: '', status: '', date: '' });
  readonly statuses: Booking['status'][] = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'];
  private hotelDate = '';
  private readonly hotel = inject(HotelApi);
  private refreshDate() { this.hotel.get<{date:string}>('hotel-date/').subscribe({next:value=>this.hotelDate=value.date,error:()=>{}}); }
  readonly label = statusLabel;
  readonly money = money;
  private applied = this.filter.getRawValue();

  constructor() { this.load(); this.refreshDate(); interval(60000).pipe(takeUntilDestroyed()).subscribe(()=>this.refreshDate()); }
  search() { this.applied = this.filter.getRawValue(); this.load(); }
  clear() { this.filter.reset(); this.search(); }
  load() { this.list.load(this.api.reservations(this.applied)); }
  select(row: Reservation) {
    this.detail.clear();
    this.payments.clear();
    this.action.feedback.set('');
    this.action.setError('');
    this.paymentAction.feedback.set('');
    this.paymentAction.setError('');
    this.receiptKey = crypto.randomUUID();
        this.paymentForm.reset({ method: 'cash', amount: '', note: '' });
    this.detail.load(this.api.reservation(row.id));
    if (this.canSeePayments()) this.payments.load(this.api.reservationPayments(row.id));
  }
  closeDetail() { this.detail.clear(); this.payments.clear(); }
  refreshDetail(id: number) {
    this.detail.load(this.api.reservation(id));
    this.payments.load(this.api.reservationPayments(id));
    this.load();
  }
  private receiptKey = crypto.randomUUID();

  record(row: Reservation) {
    const { method, amount, note } = this.paymentForm.getRawValue();
    if (!(Number(amount) > 0)) { this.paymentAction.setError('staff.amountError'); return; }
    this.paymentAction.run(this.api.recordPayment(row.id, { method, amount: String(amount), note: note.trim() }, this.receiptKey), 'event.payment.paid', () => {
      this.receiptKey = crypto.randomUUID();
        this.paymentForm.reset({ method: 'cash', amount: '', note: '' });
      this.refreshDetail(row.id);
    });
  }
  settle(row: Reservation, payment: ManagedPayment, status: 'paid' | 'cancelled' | 'refunded') {
    const action = translate({paid: 'staff.received', refunded: 'staff.refund', cancelled: 'staff.void'}[status]);
    if (!window.confirm(translate('staff.confirmPayment', {action, id: payment.id, amount: money(payment.amount)}))) return;
    this.paymentAction.run(this.api.changePayment(payment.id, status), 'member.saved', () => this.refreshDetail(row.id));
  }
  actions(row: Reservation): Booking['status'][] {
    if (row.status === 'pending') return ['confirmed', 'cancelled'];
    if (row.status === 'confirmed') return row.check_in === this.hotelDate ? ['checked_in', 'cancelled'] : ['cancelled'];
    if (row.status === 'checked_in' && row.check_out <= this.hotelDate) return ['checked_out'];
    return [];
  }
  change(row: Reservation, status: Booking['status']) {
    if (!window.confirm(translate('staff.confirmStatus', {id: row.id, status: this.label(status)}))) return;
    this.action.run(this.api.status(row.id, status), 'member.saved', updated => {
      this.detail.data.set(updated);
      this.load();
      if (this.canSeePayments()) this.payments.load(this.api.reservationPayments(updated.id));
    });
  }
}
