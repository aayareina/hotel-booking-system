import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, InjectionToken, untracked } from '@angular/core';
import { Subject, switchMap, tap } from 'rxjs';
import { language, translate } from './i18n';

export interface Account { id: number; email: string; role: 'Guest' | 'Admin'; }
export interface Credentials { email: string; password: string; }
export interface RoomType { id: number; name: string; }
export interface RoomImage { id: number; image: string; is_primary: boolean; }
export interface Room {
  id: number; room_number: string; room_type: RoomType; description: string;
  price_per_night: string; capacity: number; amenities: string[]; images: RoomImage[];
  available: boolean;
  // Average (one decimal) and number of visible reviews; the API always sends them.
  rating_average?: number | null; rating_count?: number;
  extras?: RoomExtra[];
}
export interface Stay { check_in: string; check_out: string; }
export interface Review { id: number; rating: number; comment: string; author: string; created_at: string; verified_stay?: boolean; }
// `breakdown` maps each star rating "1".."5" to how many reviews gave it.
export interface RoomReviews {
  eligible?: {id:number;check_in:string;check_out:string}[]; room: number; count: number; average: number | null; breakdown: Record<string, number>; reviews: Review[];
}
export interface ReviewInput { rating: number; comment: string; name: string; booking?: number; }
export interface RoomAvailability { room: number; bookable: boolean; booked: Stay[]; }
export interface RoomFilters extends Partial<Stay> {
  guests?: number; room_type?: number; min_price?: number; max_price?: number;
}
// `extras` are the codes of the optional extras the guest ticked; the server prices them.
export interface BookingInput extends Stay { room: number; guest_count: number; extras?: string[]; }
export type ExtraUnit = 'per_stay' | 'per_night' | 'per_guest_night';
// An extra offered with a room. Its price follows the room's level; `included` means it is free.
export interface RoomExtra { code: string; name: string; description: string; unit: ExtraUnit; price: string; included: boolean; }
export interface BookingExtra { name: string; unit: ExtraUnit; unit_price: string; included: boolean; amount: string; }
export type PaymentState = 'unpaid' | 'partial' | 'pay_at_hotel' | 'paid' | 'refunded';
export interface Booking extends Omit<BookingInput, 'extras'> {
  extras?: BookingExtra[];
  id: number; price_per_night: string; total_price: string; created_at: string; updated_at: string;
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  // Money position, always sent by the API.
  paid_amount?: string; balance_due?: string; prepayment_amount?: string;
  payment_status?: PaymentState;
}
export type PaymentMethod = 'card' | 'prepayment' | 'cash';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled';
// Card fields are required for card and prepayment, and ignored for cash (pay at the hotel).
export interface PaymentInput {
  method: PaymentMethod; card_holder?: string; card_number?: string; expiry?: string; cvv?: string;
}
export interface Payment {
  id: number; booking: number; amount: string; method: PaymentMethod; payment_method: string;
  created_at: string; paid_at: string | null; status: PaymentStatus;
}
export interface ContactInput { name: string; email: string; subject: string; message: string; }

declare const HOTEL_API_URL: string | undefined;

export const API_BASE = new InjectionToken<string>('Hotel API URL', {
  providedIn: 'root', factory: () => typeof HOTEL_API_URL === 'undefined' ? 'http://localhost:8000/api/' : HOTEL_API_URL,
});

@Injectable({ providedIn: 'root' })
export class HotelApi {
  readonly changes = new Subject<void>();
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);

  me() { return this.get<Account>('auth/me/'); }
  login(data: Credentials) { return this.post<Account>('auth/login/', data); }
  register(data: Credentials) { return this.post<Account>('auth/register/', data); }
  logout() { return this.post<void>('auth/logout/', {}); }
  rooms(filters: RoomFilters = {}) { return this.get<Room[]>('rooms/', { ...filters }); }
  room(id: number, dates: Partial<Stay> = {}) { return this.get<Room>('rooms/' + id + '/', { ...dates }); }
  availability(id: number) { return this.get<RoomAvailability>('rooms/' + id + '/availability/'); }
  roomReviews(id: number) { return this.get<RoomReviews>('rooms/' + id + '/reviews/'); }
  // Anyone can leave feedback on a room; the reply is the refreshed review list plus the new review.
  addReview(id: number, data: ReviewInput) {
    return this.post<RoomReviews & { review: Review }>('rooms/' + id + '/reviews/', data);
  }
  bookings() { return this.get<Booking[]>('bookings/'); }
  booking(id: number) { return this.get<Booking>('bookings/' + id + '/'); }
  book(data: BookingInput) { return this.post<Booking>('bookings/', data); }
  cancel(id: number) { return this.post<Booking>('bookings/' + id + '/cancel/', {}); }
  payments(id: number) { return this.get<Payment[]>('bookings/' + id + '/payments/'); }
  pay(id: number, data: PaymentInput, key?: string) {
    return this.post<{ payment: Payment; booking: Booking }>('bookings/' + id + '/pay/', data, key ? {'Idempotency-Key':key} : {});
  }
  contact(data: ContactInput) { return this.post<{ id: number }>('contact/', data); }

  get<T>(path: string, params: Record<string, string | number> = {}) {
    return this.http.get<T>(this.base + path, { params, withCredentials: true, headers: {'Accept-Language':untracked(language)} });
  }

  post<T>(path: string, body: object, headers: Record<string,string> = {}) { return this.write<T>('POST', path, body, headers); }
  patch<T>(path: string, body: object) { return this.write<T>('PATCH', path, body); }
  delete<T>(path: string) { return this.write<T>('DELETE', path); }

  private write<T>(method: string, path: string, body?: object, headers: Record<string,string> = {}) {
    // A fresh token also handles rotation at login or in another browser tab.
    return this.get<{ csrf_token: string }>('auth/csrf/').pipe(
      switchMap(({ csrf_token }) => this.http.request<T>(method, this.base + path, { body,
        withCredentials: true, headers: { ...headers, 'Accept-Language':untracked(language), 'X-CSRFToken': csrf_token },
      }).pipe(tap(() => {
        if (!path.startsWith('auth/') && path !== 'admin/login/') this.changes.next();
      }))),
    );
  }
}

function serverMessage(item: string): string {
  const balance = /^The amount exceeds the balance due \(([\d.]+)\)\.$/.exec(item);
  if (balance) return translate('shell.balanceError', {amount: balance[1]});
  const state = /^Cannot change a ([a-z ]+) (?:payment|reservation) to ([a-z ]+)\.$/.exec(item);
  if (state) return translate('shell.statusError', {
    from: translate('st.' + state[1].replaceAll(' ', '_')), to: translate('st.' + state[2].replaceAll(' ', '_')),
  });
  const extras = /^These extras are not offered for this room: (.+)\.$/.exec(item);
  if (extras) return translate('shell.extraError', {codes: extras[1]});
  const key = 'api.' + item;
  const text = translate(key);
  return text === key ? item : text;
}

export function apiError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return translate('err.generic');
  if (error.status === 0) return translate('err.network');
  const body: unknown = error.error;
  if (body && typeof body === 'object') {
    const messages = Object.entries(body).flatMap(([key, value]) => {
      const fields: Record<string, string> = {
        first_name: 'first', last_name: 'last', phone: 'phone', photo: 'photo',
        current_password: 'current_password', new_password: 'new_password', confirmation: 'confirmation',
      };
      const field = fields[key];
      const labels: Record<string, string> = {
        check_in: 'common.checkin', check_out: 'common.checkout', guest_count: 'common.guests',
        room_type: 'rooms.type', email: 'staff.email', password: 'ac.password', image: 'member.photo',
        amount: 'staff.amount', status: 'member.status', room_number: 'staff.roomNumber', room: 'nav.rooms',
        price_per_night: 'staff.nightlyRate', capacity: 'staff.capacity', description: 'member.description',
      };
      const labelKey = field ? 'member.' + field : labels[key];
      const label = labelKey ? translate(labelKey) : '';
      const items = Array.isArray(value) ? value : [value];
      return items.filter((item): item is string => typeof item === 'string')
        .map(item => {
          const message = serverMessage(item);
          return label && label !== labelKey ? label + ' — ' + message : message;
        });
    });
    if (messages.length) return messages.join(' ');
  }
  return translate('err.failed');
}
